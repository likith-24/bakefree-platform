
package AI_pro.BakerySystem.SERVICES;

import AI_pro.BakerySystem.ENTITY.BakeryEntity;
import AI_pro.BakerySystem.IO.BakeryRequest;
import AI_pro.BakerySystem.IO.BakeryResponse;
import AI_pro.BakerySystem.REPOSITORY.BakeryRepository;

import com.luciad.imageio.webp.WebPWriteParam;
import lombok.RequiredArgsConstructor;
import net.coobird.thumbnailator.Thumbnails;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;

import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.Duration;
import java.time.Instant;
import java.util.Iterator;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BakeryServiceImp implements BakeryService {

    private final S3Client s3Client;
    private final S3Presigner s3Presigner;
    private final BakeryRepository bakeryRepository;

    @Value("${aws.s3.bucketname}")
    private String bucketName;

    @Value("${aws.region}")
    private String region;

    private static final int MAX_IMAGE_DIMENSION = 960;
    private static final float WEBP_QUALITY = 0.80f;
    private static final long PRESIGNED_URL_HOURS = 1;
    // Reuse each signed URL for 55 minutes so repeated product API calls
    // do not create a different image URL on every response.
    private static final Duration PRESIGNED_URL_CACHE_TTL = Duration.ofMinutes(55);

    private ConcurrentMap<String, CachedPresignedUrl> presignedUrlCache =
            new ConcurrentHashMap<>();

    private static final class CachedPresignedUrl {
        private final String url;
        private final Instant expiresAt;

        private CachedPresignedUrl(String url, Instant expiresAt) {
            this.url = url;
            this.expiresAt = expiresAt;
        }

        private boolean isValid() {
            return Instant.now().isBefore(expiresAt);
        }
    }

    @Override
    public String uploadFile(MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Food image is required"
            );
        }

        String original = StringUtils.cleanPath(
                file.getOriginalFilename() == null
                        ? "image"
                        : file.getOriginalFilename()
        );

        String extension = "";
        int dot = original.lastIndexOf('.');

        if (dot >= 0) {
            extension = original.substring(dot).toLowerCase();
        }

        if (!List.of(".jpg", ".jpeg", ".png").contains(extension)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only JPG and PNG images are supported"
            );
        }

        // Every new upload is stored as WebP.
        String key = "bakery/" + UUID.randomUUID() + ".webp";

        try {
            byte[] originalBytes = file.getBytes();
            byte[] optimizedBytes = optimizeImage(originalBytes);

            PutObjectRequest putRequest = PutObjectRequest.builder()
                    .bucket(bucketName)
                    .key(key)
                    .contentType("image/webp")
                    .cacheControl("public, max-age=86400")
                    .build();

            s3Client.putObject(
                    putRequest,
                    RequestBody.fromBytes(optimizedBytes)
            );

            // Preserve the existing MongoDB imageUrl storage approach.
            return "https://" + bucketName
                    + ".s3." + region
                    + ".amazonaws.com/" + key;

        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (IOException ex) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Could not optimize the image: " + ex.getMessage(),
                    ex
            );
        } catch (software.amazon.awssdk.core.exception.SdkException ex) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Cloud storage (S3) error: " + ex.getMessage(),
                    ex
            );
        } catch (Exception ex) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Unexpected error during image upload: " + ex.getMessage(),
                    ex
            );
        }
    }

    private byte[] optimizeImage(byte[] originalBytes)
            throws IOException {

        BufferedImage source = ImageIO.read(
                new ByteArrayInputStream(originalBytes)
        );

        if (source == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Uploaded file is not a valid JPG or PNG image"
            );
        }

        BufferedImage image = source;

        // Resize proportionally without enlarging small images.
        if (source.getWidth() > MAX_IMAGE_DIMENSION
                || source.getHeight() > MAX_IMAGE_DIMENSION) {

            image = Thumbnails.of(source)
                    .size(MAX_IMAGE_DIMENSION, MAX_IMAGE_DIMENSION)
                    .asBufferedImage();
        }

        Iterator<ImageWriter> writers =
                ImageIO.getImageWritersByMIMEType("image/webp");

        if (!writers.hasNext()) {
            try (ByteArrayOutputStream output = new ByteArrayOutputStream()) {
                ImageIO.write(image, "jpg", output);
                return output.toByteArray();
            }
        }

        ImageWriter writer = writers.next();

        try (ByteArrayOutputStream output =
                     new ByteArrayOutputStream()) {

            try (ImageOutputStream imageOutput =
                         ImageIO.createImageOutputStream(output)) {

                if (imageOutput == null) {
                    throw new IOException(
                            "Could not create image output stream"
                    );
                }

                WebPWriteParam param =
                        new WebPWriteParam(writer.getLocale());

                param.setCompressionMode(
                        ImageWriteParam.MODE_EXPLICIT
                );

                // Use the String overload required by this WebP encoder.
                param.setCompressionType("Lossy");
                param.setCompressionQuality(WEBP_QUALITY);

                writer.setOutput(imageOutput);
                writer.write(
                        null,
                        new IIOImage(image, null, null),
                        param
                );

                imageOutput.flush();
            }

            return output.toByteArray();

        } finally {
            writer.dispose();
        }
    }

    @Override
    public BakeryResponse addFood(
            BakeryRequest request,
            MultipartFile file
    ) {
        validate(request);

        BakeryEntity entity = convertToEntity(request);
        entity.setImageUrl(uploadFile(file));

        return convertToResponse(
                bakeryRepository.save(entity)
        );
    }

    @Override
    public List<BakeryResponse> readBakery() {
        return bakeryRepository.findAll()
                .stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public BakeryResponse readBakery(String id) {
        return convertToResponse(findEntity(id));
    }

    @Override
    public BakeryResponse updateFood(
            String id,
            BakeryRequest request,
            MultipartFile file
    ) {
        validate(request);

        BakeryEntity entity = findEntity(id);

        entity.setName(request.getName());
        entity.setDescription(request.getDescription());
        entity.setCategory(request.getCategory());
        entity.setPrice(request.getPrice());
        entity.setStock(request.getStock());

        if (file != null && !file.isEmpty()) {
            String oldImageUrl = entity.getImageUrl();

            // Upload replacement first.
            String newImageUrl = uploadFile(file);
            entity.setImageUrl(newImageUrl);

            deleteImageIfPresent(oldImageUrl);
        }

        return convertToResponse(
                bakeryRepository.save(entity)
        );
    }

    @Override
    public boolean deleteFile(String filename) {

        if (filename == null || filename.isBlank()) {
            return false;
        }

        String key = extractS3Key(filename);

        if (key == null || key.isBlank()) {
            return false;
        }

        s3Client.deleteObject(
                DeleteObjectRequest.builder()
                        .bucket(bucketName)
                        .key(key)
                        .build()
        );

        // Do not retain a signed URL for an image that has been deleted.
        presignedUrlCache.remove(key);

        return true;
    }

    @Override
    public void deleteBakery(String id) {
        BakeryEntity entity = findEntity(id);

        deleteImageIfPresent(entity.getImageUrl());
        bakeryRepository.deleteById(id);
    }

    private BakeryEntity findEntity(String id) {
        return bakeryRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Food not found: " + id
                ));
    }

    private void deleteImageIfPresent(String imageUrl) {

        if (imageUrl == null || imageUrl.isBlank()) {
            return;
        }

        String key = extractS3Key(imageUrl);

        if (key != null && !key.isBlank()) {
            deleteFile(key);
        }
    }

    private String extractS3Key(String imageUrlOrKey) {

        if (imageUrlOrKey == null || imageUrlOrKey.isBlank()) {
            return null;
        }

        int hostEnd = imageUrlOrKey.indexOf(".amazonaws.com/");
        String key;

        if (hostEnd >= 0) {
            key = imageUrlOrKey.substring(
                    hostEnd + ".amazonaws.com/".length()
            );
        } else if (!imageUrlOrKey.startsWith("http://")
                && !imageUrlOrKey.startsWith("https://")) {
            key = imageUrlOrKey;
        } else {
            return null;
        }

        int queryIndex = key.indexOf('?');

        if (queryIndex >= 0) {
            key = key.substring(0, queryIndex);
        }

        return key;
    }

    private String generatePresignedUrl(String imageUrl) {

        String key = extractS3Key(imageUrl);

        if (key == null || key.isBlank()) {
            return imageUrl;
        }

        try {
            CachedPresignedUrl cached = presignedUrlCache.get(key);
            if (cached != null && cached.isValid()) {
                return cached.url;
            }

            GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                    .bucket(bucketName)
                    .key(key)
                    // Override response metadata so existing objects also tell
                    // the browser may cache the image response privately for one day.
                    .responseCacheControl("private, max-age=86400")
                    .build();

            GetObjectPresignRequest presignRequest =
                    GetObjectPresignRequest.builder()
                            .signatureDuration(
                                    Duration.ofHours(PRESIGNED_URL_HOURS)
                            )
                            .getObjectRequest(getObjectRequest)
                            .build();

            String signedUrl = s3Presigner
                    .presignGetObject(presignRequest)
                    .url()
                    .toString();

            CachedPresignedUrl replacement = new CachedPresignedUrl(
                    signedUrl,
                    Instant.now().plus(PRESIGNED_URL_CACHE_TTL)
            );

            presignedUrlCache.put(key, replacement);
            return signedUrl;
        } catch (Exception ex) {
            // S3 presigning failure should never crash the read/create response if the entity is already saved
            return imageUrl;
        }
    }

    private void validate(BakeryRequest request) {

        if (request == null
                || request.getName() == null
                || request.getName().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Food name is required"
            );
        }

        if (request.getPrice() < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Price cannot be negative"
            );
        }

        if (request.getStock() < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Stock cannot be negative"
            );
        }
    }

    private BakeryEntity convertToEntity(BakeryRequest request) {
        return BakeryEntity.builder()
                .name(request.getName())
                .description(request.getDescription())
                .category(request.getCategory())
                .price(request.getPrice())
                .stock(request.getStock())
                .build();
    }

    private BakeryResponse convertToResponse(BakeryEntity entity) {

        String imageUrl = entity.getImageUrl();

        if (imageUrl != null && !imageUrl.isBlank()) {
            imageUrl = generatePresignedUrl(imageUrl);
        }

        return BakeryResponse.builder()
                .id(entity.getId())
                .name(entity.getName())
                .description(entity.getDescription())
                .category(entity.getCategory())
                .price(entity.getPrice())
                .stock(entity.getStock())
                .imageUrl(imageUrl)
                .build();
    }
}
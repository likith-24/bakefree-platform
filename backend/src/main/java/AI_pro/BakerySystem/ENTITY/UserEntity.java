package AI_pro.BakerySystem.ENTITY;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.index.Indexed;

import java.time.Instant;

@Document(collection = "users")
public class UserEntity {

    @Id
    private String id;

    private String googleId;
    private String name;
    private String email;
    @Indexed(unique = true, sparse = true)
    private String phoneNumber;
    private boolean phoneVerified;
    private String password;
    private String profilePicture;
    private String authProvider;
    private String role;

    private boolean emailVerified;

    private String verificationOtp;
    private Instant verificationOtpExpiry;
    private int verificationOtpAttempts;

    private String resetPasswordOtp;
    private Instant resetPasswordOtpExpiry;
    private int resetPasswordOtpAttempts;

    private Instant createdAt;
    private Instant updatedAt;

    public UserEntity() {
    }

    public UserEntity(
            String googleId,
            String name,
            String email,
            String password,
            String profilePicture,
            String authProvider,
            String role
    ) {
        this.googleId = googleId;
        this.name = name;
        this.email = email;
        this.password = password;
        this.profilePicture = profilePicture;
        this.authProvider = authProvider;
        this.role = role;
        this.emailVerified = false;
        this.verificationOtpAttempts = 0;
        this.resetPasswordOtpAttempts = 0;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getGoogleId() {
        return googleId;
    }

    public void setGoogleId(String googleId) {
        this.googleId = googleId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public boolean isPhoneVerified() {
        return phoneVerified;
    }

    public void setPhoneVerified(boolean phoneVerified) {
        this.phoneVerified = phoneVerified;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getProfilePicture() {
        return profilePicture;
    }

    public void setProfilePicture(String profilePicture) {
        this.profilePicture = profilePicture;
    }

    public String getAuthProvider() {
        return authProvider;
    }

    public void setAuthProvider(String authProvider) {
        this.authProvider = authProvider;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public boolean isEmailVerified() {
        return emailVerified;
    }

    public void setEmailVerified(boolean emailVerified) {
        this.emailVerified = emailVerified;
    }

    public String getVerificationOtp() {
        return verificationOtp;
    }

    public void setVerificationOtp(String verificationOtp) {
        this.verificationOtp = verificationOtp;
    }

    public Instant getVerificationOtpExpiry() {
        return verificationOtpExpiry;
    }

    public void setVerificationOtpExpiry(Instant verificationOtpExpiry) {
        this.verificationOtpExpiry = verificationOtpExpiry;
    }

    public int getVerificationOtpAttempts() {
        return verificationOtpAttempts;
    }

    public void setVerificationOtpAttempts(int verificationOtpAttempts) {
        this.verificationOtpAttempts = verificationOtpAttempts;
    }

    public String getResetPasswordOtp() {
        return resetPasswordOtp;
    }

    public void setResetPasswordOtp(String resetPasswordOtp) {
        this.resetPasswordOtp = resetPasswordOtp;
    }

    public Instant getResetPasswordOtpExpiry() {
        return resetPasswordOtpExpiry;
    }

    public void setResetPasswordOtpExpiry(Instant resetPasswordOtpExpiry) {
        this.resetPasswordOtpExpiry = resetPasswordOtpExpiry;
    }

    public int getResetPasswordOtpAttempts() {
        return resetPasswordOtpAttempts;
    }

    public void setResetPasswordOtpAttempts(int resetPasswordOtpAttempts) {
        this.resetPasswordOtpAttempts = resetPasswordOtpAttempts;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}

package AI_pro.BakerySystem.REPOSITORY;

import AI_pro.BakerySystem.ENTITY.OrderEntity;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Collection;
import java.time.Instant;

public interface OrderRepository extends MongoRepository<OrderEntity, String> {
    List<OrderEntity> findByCustomerIdOrderByCreatedAtDesc(String customerId);
    List<OrderEntity> findByCustomerIdInOrderByCreatedAtDesc(Collection<String> customerIds);
    java.util.Optional<OrderEntity> findByRazorpayOrderIdAndCustomerId(String razorpayOrderId, String customerId);
    java.util.Optional<OrderEntity> findByRazorpayOrderId(String razorpayOrderId);
    java.util.Optional<OrderEntity> findByCheckoutRequestIdAndCustomerId(String checkoutRequestId, String customerId);
    List<OrderEntity> findByStatusAndCreatedAtBeforeOrderByCreatedAtAsc(String status, Instant cutoff);
}

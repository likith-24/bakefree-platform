# BakeFree

BakeFree is an online bakery with a React storefront, a separate admin interface and a Spring Boot API backed by MongoDB. [Browse the live storefront](https://bakefree-customer-store.vercel.app/).

## Follow an order

1. The API reloads products and prices before it calculates the order total. The customer sends product IDs and quantities.
2. A conditional MongoDB update reserves an item only when enough stock remains. If a later reservation fails, the order handler restores earlier reservations.
3. For a Razorpay checkout, the server verifies the signature and checks the gateway order ID, amount and currency before confirming payment. A captured payment can require a refund if inventory changes during checkout.

The payment code can be reviewed without placing an order. Use only test credentials in a local environment.

## Code guide

| Area | Where to start |
| --- | --- |
| Checkout and inventory | [OrderController.java](backend/src/main/java/AI_pro/BakerySystem/CONTROLLER/OrderController.java) |
| Roles and Google sign-in | [SecurityConfig.java](backend/src/main/java/AI_pro/BakerySystem/CONFIG/SecurityConfig.java) |
| Verification and recovery | [OtpService.java](backend/src/main/java/AI_pro/BakerySystem/SERVICES/OtpService.java) |
| Image processing and S3 | [BakeryServiceImp.java](backend/src/main/java/AI_pro/BakerySystem/SERVICES/BakeryServiceImp.java) |
| Customer and admin clients | [Storefront](customer-frontend/src) and [admin dashboard](frontend/src) |

## Build and test

Use JDK 21 and Maven 3.9 or the included Maven wrapper. The following commands run from the repository root.

```sh
mvn -f backend/pom.xml -Dtest=AiRecommendationServiceTest test
npm --prefix customer-frontend ci
npm --prefix customer-frontend run build
npm --prefix frontend ci
npm --prefix frontend run build
```

The [Spring configuration](backend/src/main/resources/application.properties) lists the environment variables. Supply your own MongoDB, Google OAuth, S3, mail and test payment settings to run the connected application. Set the client API origin with `VITE_API_BASE_URL` or `VITE_API_URL` as appropriate for each client. Keep secrets out of browser variables.

This public source snapshot omits deployment files, account details and private configuration. The [admin UI](frontend/LICENSE) is adapted from [Sat Naing’s Shadcn Admin](https://github.com/satnaing/shadcn-admin).

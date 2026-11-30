package com.tripora.food;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Business logic for demo food ordering. Prices are always server-computed. */
@Service
@Transactional
public class FoodService {

    private final RestaurantRepository restaurants;
    private final MenuItemRepository menuItems;
    private final FoodOrderRepository orders;
    private final FoodProvider provider;
    private final ObjectMapper mapper;

    public FoodService(RestaurantRepository restaurants,
                       MenuItemRepository menuItems,
                       FoodOrderRepository orders,
                       FoodProvider provider,
                       ObjectMapper mapper) {
        this.restaurants = restaurants;
        this.menuItems = menuItems;
        this.orders = orders;
        this.provider = provider;
        this.mapper = mapper;
    }

    public List<StationDto> eligibleStations(String pnr) {
        try {
            return provider.eligibleStations(pnr);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<RestaurantDto> restaurantsForStation(String stationCode, boolean vegOnly) {
        List<Restaurant> found = vegOnly
                ? restaurants.findByStationCodeAndVegOnlyTrueAndActiveTrue(stationCode)
                : restaurants.findByStationCodeAndActiveTrue(stationCode);
        return found.stream().map(RestaurantDto::from).toList();
    }

    @Transactional(readOnly = true)
    public List<MenuItemDto> menuForRestaurant(UUID restaurantId, boolean vegOnly) {
        Restaurant restaurant = restaurants.findById(restaurantId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Restaurant not found"));
        if (!restaurant.isActive()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Restaurant not found");
        }
        List<MenuItem> items = vegOnly
                ? menuItems.findByRestaurantIdAndVegTrueAndAvailableTrue(restaurantId)
                : menuItems.findByRestaurantIdAndAvailableTrueOrderByCategoryAscNameAsc(restaurantId);
        return items.stream().map(MenuItemDto::from).toList();
    }

    /**
     * Places a demo order. Idempotent when the caller sends an
     * {@code Idempotency-Key} header — a repeated key returns the original
     * order instead of creating a duplicate.
     */
    public FoodOrderDto placeOrder(String userEmail, FoodOrderRequest request,
                                   String idempotencyKey) {
        if (idempotencyKey != null && !idempotencyKey.isBlank()) {
            Optional<FoodOrder> existing = orders.findByIdempotencyKey(idempotencyKey);
            if (existing.isPresent()) {
                return FoodOrderDto.from(existing.get(), mapper);
            }
        }

        Restaurant restaurant = restaurants.findById(request.restaurantId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Restaurant not found"));
        if (!restaurant.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Restaurant is not accepting orders");
        }
        if (!restaurant.getStationCode().equalsIgnoreCase(request.deliveryStation())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Restaurant does not deliver at station " + request.deliveryStation());
        }
        // Delivery station must be on the demo route for the PNR.
        boolean stationEligible = provider.eligibleStations(request.pnr()).stream()
                .anyMatch(s -> s.stationCode().equalsIgnoreCase(request.deliveryStation())
                        && s.deliveryAvailable());
        if (!stationEligible) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Food delivery is not available at station " + request.deliveryStation()
                            + " for this PNR (demo route)");
        }

        List<FoodOrderItemDto> lines = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;
        for (OrderItemRequest item : request.items()) {
            MenuItem menuItem = menuItems.findById(item.menuItemId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Menu item not found: " + item.menuItemId()));
            if (!menuItem.getRestaurant().getId().equals(restaurant.getId())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Menu item " + menuItem.getName()
                                + " does not belong to the selected restaurant");
            }
            if (!menuItem.isAvailable()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Menu item is unavailable: " + menuItem.getName());
            }
            BigDecimal lineTotal = menuItem.getPrice()
                    .multiply(BigDecimal.valueOf(item.quantity()));
            total = total.add(lineTotal);
            lines.add(new FoodOrderItemDto(menuItem.getId(), menuItem.getName(),
                    menuItem.getPrice(), item.quantity(), menuItem.isVeg()));
        }
        total = total.add(restaurant.getDeliveryFee());
        if (total.compareTo(restaurant.getMinOrder()) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Order total is below the minimum order of ₹" + restaurant.getMinOrder());
        }

        FoodOrder order = new FoodOrder();
        order.setOrderNo(generateOrderNo());
        order.setUserEmail(userEmail);
        order.setTrainPnr(request.pnr());
        order.setDeliveryStation(request.deliveryStation().toUpperCase());
        order.setRestaurant(restaurant);
        order.setTotalAmount(total);
        order.setStatus(FoodOrderStatus.PLACED);
        order.setPaymentRef(request.paymentRef());
        if (idempotencyKey != null && !idempotencyKey.isBlank()) {
            order.setIdempotencyKey(idempotencyKey);
        }
        try {
            order.setItemsJson(mapper.writeValueAsString(lines));
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Could not serialise order items");
        }
        FoodOrder saved = orders.save(order);
        return FoodOrderDto.from(saved, mapper);
    }

    @Transactional(readOnly = true)
    public List<FoodOrderDto> myOrders(String userEmail) {
        return orders.findByUserEmailOrderByCreatedAtDesc(userEmail).stream()
                .map(o -> FoodOrderDto.from(o, mapper))
                .toList();
    }

    @Transactional(readOnly = true)
    public FoodOrderDto getOrder(String userEmail, String orderNo) {
        FoodOrder order = orders.findByOrderNoAndUserEmail(orderNo, userEmail)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Food order not found"));
        return FoodOrderDto.from(order, mapper);
    }

    public FoodOrderDto cancelOrder(String userEmail, String orderNo) {
        FoodOrder order = orders.findByOrderNoAndUserEmail(orderNo, userEmail)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Food order not found"));
        if (order.getStatus() != FoodOrderStatus.PLACED
                && order.getStatus() != FoodOrderStatus.PREPARING) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Order cannot be cancelled in status " + order.getStatus());
        }
        order.setStatus(FoodOrderStatus.CANCELLED);
        return FoodOrderDto.from(orders.save(order), mapper);
    }

    public FoodOrderDto rateOrder(String userEmail, String orderNo, RateOrderRequest request) {
        FoodOrder order = orders.findByOrderNoAndUserEmail(orderNo, userEmail)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Food order not found"));
        if (order.getStatus() != FoodOrderStatus.DELIVERED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Only delivered orders can be rated");
        }
        order.setRating(request.rating());
        order.setRatingComment(request.comment());
        return FoodOrderDto.from(orders.save(order), mapper);
    }

    private String generateOrderNo() {
        for (int attempt = 0; attempt < 3; attempt++) {
            String candidate = "TRP-FOOD-"
                    + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
            if (orders.findByOrderNo(candidate).isEmpty()) {
                return candidate;
            }
        }
        throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                "Could not generate a unique order number");
    }
}

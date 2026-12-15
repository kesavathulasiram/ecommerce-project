package ecommerce_backend.dto;

import java.util.List;
import java.util.Map;

public record DashboardResponse(
        long totalProducts,
        long totalUsers,
        long totalOrders,
        double totalRevenue,
        double pendingRevenue,
        long lowStockProducts,
        long outOfStockProducts,
        Map<String, Long> ordersByStatus,
        List<NameValue> categoryBreakdown,
        List<MonthRevenue> monthlyRevenue,
        List<RecentOrder> recentOrders
) {
    public record NameValue(String name, long value) {
    }

    public record MonthRevenue(String month, double revenue) {
    }

    public record RecentOrder(String id, String customerName, double amount, String status, String createdAt) {
    }
}

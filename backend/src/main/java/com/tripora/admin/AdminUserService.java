package com.tripora.admin;

import com.tripora.admin.dto.AdminUserView;
import java.sql.Timestamp;
import java.util.List;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/**
 * Admin user management, implemented with {@link JdbcTemplate} because the
 * User entity lives in the auth/user module owned by another worker.
 *
 * <p>Real {@code users} table contract (V1__init.sql):
 * {@code id UUID, name VARCHAR, email VARCHAR, role VARCHAR,
 * email_verified BOOLEAN, phone VARCHAR, created_at TIMESTAMPTZ}.
 * There is no {@code enabled} column in V1; {@code V10__admin_audit.sql}
 * adds it ({@code ALTER TABLE users ADD COLUMN IF NOT EXISTS enabled}).
 * Until that migration runs (e.g. H2 create-drop tests, where the schema
 * comes from the User entity), the list query falls back to reporting every
 * account as enabled, and disable/enable reports that the operation is
 * unavailable instead of failing with a raw SQL error.</p>
 */
@Service
public class AdminUserService {

    private final JdbcTemplate jdbcTemplate;

    public AdminUserService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<AdminUserView> listUsers(int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        int offset = Math.max(page, 0) * safeSize;
        String withEnabled = "SELECT id, name, email, role, COALESCE(enabled, TRUE) AS enabled, created_at "
                + "FROM users ORDER BY created_at DESC LIMIT ? OFFSET ?";
        String withoutEnabled = "SELECT id, name, email, role, TRUE AS enabled, created_at "
                + "FROM users ORDER BY created_at DESC LIMIT ? OFFSET ?";
        try {
            return jdbcTemplate.query(withEnabled, this::mapUser, safeSize, offset);
        } catch (DataAccessException e) {
            return jdbcTemplate.query(withoutEnabled, this::mapUser, safeSize, offset);
        }
    }

    public long countUsers() {
        try {
            Long count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM users", Long.class);
            return count == null ? 0 : count;
        } catch (DataAccessException e) {
            return 0;
        }
    }

    public void setEnabled(String userId, boolean enabled) {
        try {
            int updated = jdbcTemplate.update("UPDATE users SET enabled = ? WHERE id = ?::uuid",
                    enabled, userId);
            if (updated == 0) {
                throw new IllegalArgumentException("User not found: " + userId);
            }
        } catch (DataAccessException e) {
            throw new IllegalArgumentException(
                    "User account status cannot be changed: the users.enabled column is not present "
                            + "(run Flyway migration V10 first)");
        }
    }

    private AdminUserView mapUser(java.sql.ResultSet rs, int rowNum) throws java.sql.SQLException {
        Timestamp createdAt = rs.getTimestamp("created_at");
        return new AdminUserView(
                rs.getString("id"),
                rs.getString("name"),
                rs.getString("email"),
                rs.getString("role"),
                rs.getBoolean("enabled"),
                createdAt == null ? null : createdAt.toLocalDateTime());
    }
}

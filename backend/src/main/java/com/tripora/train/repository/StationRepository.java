package com.tripora.train.repository;

import com.tripora.train.entity.Station;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface StationRepository extends JpaRepository<Station, Long> {

    Optional<Station> findByCode(String code);

    boolean existsByCode(String code);

    @Query("SELECT s FROM Station s WHERE "
            + "LOWER(s.code) LIKE LOWER(CONCAT('%', :query, '%')) "
            + "OR LOWER(s.name) LIKE LOWER(CONCAT('%', :query, '%')) "
            + "OR LOWER(s.city) LIKE LOWER(CONCAT('%', :query, '%')) "
            + "ORDER BY s.code")
    List<Station> search(@Param("query") String query);
}

package com.tripora.train.repository;

import com.tripora.train.entity.Train;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TrainRepository extends JpaRepository<Train, Long> {

    Optional<Train> findByNumber(String number);

    List<Train> findBySourceCodeAndDestinationCode(String sourceCode, String destinationCode);

    boolean existsByNumber(String number);
}

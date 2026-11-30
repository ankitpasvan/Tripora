package com.tripora.train.repository;

import com.tripora.train.entity.TrainClassFare;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TrainClassFareRepository extends JpaRepository<TrainClassFare, Long> {

    List<TrainClassFare> findByTrainId(Long trainId);

    Optional<TrainClassFare> findByTrainIdAndTravelClass(Long trainId, String travelClass);
}

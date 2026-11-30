package com.tripora.train.repository;

import com.tripora.train.entity.TrainStop;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TrainStopRepository extends JpaRepository<TrainStop, Long> {

    List<TrainStop> findByTrainIdOrderBySequenceNumberAsc(Long trainId);
}

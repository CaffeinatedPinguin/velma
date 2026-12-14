package dev.velma.tasks;

import jakarta.persistence.EntityManager;
import org.springframework.http.HttpStatus;

/** A test fixture: a module model type with Spring and JPA dependencies, which both domain rules reject. */
public interface ViolatingTaskModel {

    HttpStatus status();

    EntityManager manager();
}

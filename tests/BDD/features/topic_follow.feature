@following
Feature: Following a topic
  Background:
    Given a public topic exists

  Scenario: Follow a topic
    Given I am signed in as a member
    When I toggle the topic follow button
    Then I should be following the topic

  Scenario: Unfollow a topic
    Given I am signed in as a member
    And I already follow the topic
    When I toggle the topic follow button
    Then I should no longer follow the topic

  Scenario: A guest cannot follow a topic
    When I toggle the topic follow button
    Then the request should return 401
    And the topic should have no followers

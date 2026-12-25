@moderation
Feature: Topic ban management
  Background:
    Given a public topic exists
    And another member belongs to the community

  Scenario: Moderator bans a member
    Given I moderate the topic
    When I ban the other member for spam
    Then the request should return 200
    And the moderator record should identify the ban issuer

  @defect @DEF-001
  Scenario: An administrator who also moderates the topic issues an administrator ban
    Given I am an administrator who moderates the topic
    When I ban the other member for spam
    Then the request should return 200
    And the administrator account should identify the ban issuer

  Scenario: Ordinary members cannot ban others
    Given I am signed in as a member
    When I ban the other member for spam
    Then the request should return 403
    And the other member should have no ban

  Scenario: A ban cannot be duplicated
    Given I moderate the topic
    And the other member is already banned
    When I ban the other member for spam
    Then the request should return 400
    And the original ban should remain unchanged

  Scenario: Moderator lifts an existing ban
    Given I moderate the topic
    And the other member is already banned
    When I unban the other member
    Then the request should return 200
    And the other member should have no ban

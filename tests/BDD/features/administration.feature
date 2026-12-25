@administration
Feature: Manage administrator roles
  Scenario: Promote a member
    Given I am signed in as an administrator
    And another member belongs to the community
    When I promote the other member
    Then the promotion should succeed

  Scenario: Remove administrator privileges
    Given I am signed in as an administrator
    And another administrator belongs to the community
    When I remove the other administrator
    Then the other administrator should become a member

  Scenario: A member cannot grant administrator privileges
    Given I am signed in as a member
    And another member belongs to the community
    When I promote the other member
    Then I should be denied and the other member should retain their role

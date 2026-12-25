@answers
Feature: Select an accepted answer
  Background:
    Given a post with a comment in a topic

  Scenario: The author accepts an answer
    Given I am the post author
    When I select the comment as the answer
    Then the selected comment should be the only accepted answer

  Scenario: The author replaces an answer
    Given I am the post author
    And a different comment is already accepted
    When I select the comment as the answer
    Then the selected comment should be the only accepted answer

  Scenario: A different member cannot replace an answer
    Given I am signed in as a member
    And a different comment is already accepted
    When I select the comment as the answer
    Then the request should return 403
    And the previous answer should remain selected

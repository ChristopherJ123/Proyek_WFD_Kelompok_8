@voting
Feature: Voting on posts and comments
  As a member of WHY?
  I want to change or remove my vote
  So that each target reflects my current opinion.

  Background:
    Given a post with a comment in a topic

  @post
  Scenario Outline: Cast, remove or switch a post vote
    Given I am signed in as a member
    And my current post vote is <previous>
    When I submit my <direction> on the post
    Then the vote totals should be <up> up and <down> down
    And my stored post vote should be <result>

    Examples:
      | previous | direction | up | down | result   |
      | none     | upvote    | 1  | 0    | upvote   |
      | none     | downvote  | 0  | 1    | downvote |
      | upvote   | upvote    | 0  | 0    | none     |
      | downvote | downvote  | 0  | 0    | none     |
      | upvote   | downvote  | 0  | 1    | downvote |
      | downvote | upvote    | 1  | 0    | upvote   |

  @comment
  Scenario: A comment vote leaves my post vote intact
    Given I am signed in as a member
    And my current post vote is upvote
    When I submit my downvote on the comment
    Then the vote totals should be 0 up and 1 down
    And my stored comment vote should be downvote
    And my stored post vote should be upvote

  @access
  Scenario: Guests cannot vote
    When I submit my upvote on the post
    Then the vote should be rejected with status 401
    And no votes should be stored

  @access
  Scenario: A topic ban prevents voting
    Given I am signed in as a member
    And I am banned from the topic
    When I submit my upvote on the post
    Then the vote should be rejected with status 403
    And no votes should be stored

  @validation
  Scenario: A vote needs a direction
    Given I am signed in as a member
    When I submit a vote without a direction
    Then the vote should be rejected with status 422
    And no votes should be stored

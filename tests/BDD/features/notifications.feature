@notifications
Feature: Read notifications
  Background:
    Given I am signed in as a member

  Scenario Outline: Open a notification addressed to me
    Given I have an unread <kind> notification
    When I open that notification
    Then the notification should take me to its destination
    And it should be marked as read for me

    Examples:
      | kind            |
      | accepted answer |
      | reply           |
      | post upvote     |
      | direct message  |

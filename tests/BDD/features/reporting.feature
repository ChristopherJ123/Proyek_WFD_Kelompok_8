@reporting
Feature: Report inappropriate content
  Background:
    Given a post with a comment in a topic
    And I am signed in as a member

  Scenario Outline: Submit a first report
    When I report the <target> for spam
    Then the request should return 200
    And only my report for the <target> should exist

    Examples:
      | target  |
      | post    |
      | comment |

  Scenario Outline: Reject duplicate reports from the same member
    Given I already reported the <target> for spam
    When I report the <target> for spam
    Then the request should return 400
    And only my report for the <target> should exist

    Examples:
      | target  |
      | post    |
      | comment |

  @defect @DEF-002
  Scenario: Conflicting comment identifiers cannot duplicate a report
    Given I already reported the comment for spam
    When I submit the same report using a different comment in the URL
    Then the conflicting report should be rejected without a second record

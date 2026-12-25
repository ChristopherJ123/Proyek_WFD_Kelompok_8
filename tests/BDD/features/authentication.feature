@authentication
Feature: Account access
  Background:
    Given I have a registered account

  Scenario Outline: Sign in using either account identifier
    When I log in with my <identifier> and the correct password
    Then I should reach the dashboard as the account owner

    Examples:
      | identifier |
      | username   |
      | email      |

  Scenario: A wrong password cannot start a session
    When I log in with my username and the wrong password
    Then I should see a login error and remain a guest

  Scenario: Signing out ends the session
    Given I am logged into my account
    When I sign out
    Then I should reach the dashboard as a guest

# Testing WHY? — a guide for new contributors

WHY? is a Laravel 12 discussion forum. Users follow topics, vote, send messages, and report content. Moderators manage bans, post authors select answers, and administrators manage roles. This guide covers the Software Testing and Quality Assurance (STQA) work completed in milestones 1–3.

**Start here.** Run `.\tests\coverage-services.ps1` from the repository root in PowerShell. Open the [combined HTML report](reports/combined/html/index.html), then read [the follow test](tests/Unit/Services/TopicFollowServiceTest.php) beside [its service](app/Services/TopicFollowService.php). The setup below explains what to install on a fresh checkout.

## 1. What the results mean

| Suite | Cases | Assertions | Question answered |
|---|---:|---:|---|
| Service unit tests | 63 | 268 | Given controlled inputs and dependencies, what decisions and calls does each service make? |
| HTTP characterization tests | 24 | 145 | Do the routes still produce the previously observed responses and database changes? |
| Combined regression run | 87 | 413 | Do both sets of checks still pass together? |

The [coverage configuration](tests/coverage-services.xml) measures only `app/Services` while Pest runs `tests/Unit/Services`. The eight services reached **97/97 executable lines, 19/19 methods and 8/8 classes** in one run. The report counts constructors among methods. These numbers describe the current revision. The directory-based configuration will include new services and service tests automatically.

Each executable line ran at least once. A line with two conditions can execute without exercising every combination. For example, the vote tests exercise post counts while the HTTP tests exercise comment counts. Line coverage alone cannot establish that both targets work. Branch and path coverage were not collected. Controllers, repositories, models, views, and the starter authentication tests are outside this coverage scope.

## 2. Setup and commands

Run commands from the project root. The verified Windows setup used CLI PHP 8.4.2, Pest 3.8.2, Mockery, and Xdebug 3.5.3. The project declares PHP ^8.2. Use the locked dependencies in [composer.lock](composer.lock).

~~~powershell
php -v
php --ini
composer install
php vendor/bin/pest --version
~~~

Keep Composer development dependencies enabled. On a fresh local checkout without an environment file, set up Laravel before running HTTP tests. Preserve any existing application key.

~~~powershell
if (!(Test-Path .env)) {
    Copy-Item .env.example .env
    php artisan key:generate
}
~~~

### Fast feedback without coverage

~~~powershell
# All eight services
php vendor/bin/pest tests/Unit/Services

# One service
php vendor/bin/pest tests/Unit/Services/TopicBanServiceTest.php

# Only cases whose names contain "duplicate"
php vendor/bin/pest tests/Unit/Services --filter duplicate
~~~

These unit tests run without a web server or a database connection. Pest uses PHPUnit underneath. [tests/Pest.php](tests/Pest.php) applies Laravel's TestCase and RefreshDatabase to the Feature directory only.

### Generate coverage

The [PowerShell runner](tests/coverage-services.ps1) uses CLI Xdebug if loaded. Otherwise it looks for `vendor/xdebug-local/xdebug.dll`. That DLL is local and ignored by Git. On a fresh machine use the [Xdebug installation wizard](https://xdebug.org/wizard) or [download page](https://xdebug.org/download) to match CLI PHP. Check the PHP version, architecture, thread safety and compiler with the following command.

~~~powershell
php -i | Select-String 'PHP Extension Build|Architecture|Thread Safety|Compiler'
~~~

The current Windows DLL matches PHP 8.4, x64, NTS, VS17. A different PHP build may need a different extension. Xdebug is only needed for coverage.

~~~powershell
.\tests\coverage-services.ps1
Start-Process .\reports\combined\html\index.html
~~~

The runner sets `XDEBUG_MODE=coverage` for the run and restores the previous value afterward. It fails on an empty suite or PHPUnit warnings. It creates these local artifacts under `reports/combined`.

| File | How to use it |
|---|---|
| [html/index.html](reports/combined/html/index.html) | Click a class to inspect covered and uncovered lines. Keep the entire HTML folder together when sharing. |
| [html/dashboard.html](reports/combined/html/dashboard.html) | Explore the distribution of coverage and complexity. |
| [clover.xml](reports/combined/clover.xml) | Machine-readable metrics by source file. |
| [junit.xml](reports/combined/junit.xml) | Individual test outcomes, counts and timings. |

Generated files are ignored by Git. Regenerate them after changes and check the exit status before using a report. Use `.\tests\coverage-milestone1.ps1`, `.\tests\coverage-milestone2.ps1` or `.\tests\coverage-milestone3.ps1` for the original milestone scopes.

### Run characterization and unit tests together

**Database safety matters.** RefreshDatabase can rebuild tables on the configured connection. Use an isolated in-memory SQLite database. A cached development configuration can override environment settings, so the following commands point Laravel to an unused cache path. Run in a fresh PowerShell session and close it afterward to discard its environment overrides.

~~~powershell
$env:APP_ENV = 'testing'
$env:APP_CONFIG_CACHE = 'bootstrap/cache/milestone-test-config.php'
if (Test-Path $env:APP_CONFIG_CACHE) { throw 'Choose an unused test config cache path.' }
$env:DB_CONNECTION = 'sqlite'
$env:DB_DATABASE = ':memory:'
$env:DB_URL = ''
$phpOptions = @()
if (-not (php -m | Select-String '^pdo_sqlite$')) {
    $phpOptions = @('-d', 'extension=pdo_sqlite')
}
php @phpOptions vendor/bin/pest tests/Feature/Characterization tests/Unit/Services --compact
~~~

Remove `tests/Unit/Services` from the last command for the 24 HTTP cases alone. SQLite must be available in the CLI PHP installation. These tests use Laravel's in-process HTTP client, migrations and seeded test rows. SQLite behavior may differ from a deployed MySQL database.

## 3. How the application was made testable

The original controllers combined request handling, business decisions and database work. Each milestone began with HTTP tests against the original implementation. Selected decisions then moved into services. The same HTTP tests ran again after extraction, followed by isolated service tests. A regression means an observed behavior changed. A defect means the behavior conflicts with an expected requirement. A characterization test can pass while documenting a defect.

~~~text
HTTP request → middleware → controller → service → Eloquent / repository
               |_________ characterization test with SQLite __________|
                                         |__ unit test with doubles __|
~~~

Controllers still handle request validation, route binding, redirects, JSON responses and HTTP status codes. For example, PostController checks a ban before validating a vote. The service receives the vote only after those checks. TopicBanService delegates most persistence to [TopicBanRepository](app/Repositories/TopicBanRepository.php). Other services use injected Eloquent models, model relations or collections. Laravel resolves service dependencies when calling controllers.

### Read a test in three steps

Use [TopicFollowServiceTest](tests/Unit/Services/TopicFollowServiceTest.php) as a worked example.

1. **Arrange.** The test creates a mock user and relationship. For the case named `restore absent`, membership begins as false. The stub supplies false and then true on successive lookups.
2. **Act.** The test calls `toggle($user, 5)` twice. The real service decides whether to attach or detach topic 5.
3. **Assert.** Pest expects true and then false. Mockery also verifies one attach followed by one detach on the correct topic. A wrong method order fails even when both return values look right.

The mock simulates membership. The [HTTP follow case](tests/Feature/Characterization/CommunityInteractionTest.php) checks actual pivot-table row counts after each request. These checks answer complementary questions.

## 4. Service map and test design

Each service link opens the production implementation. The test count links to the matching Pest file. Dataset rows count as individual cases.

| Milestone | Service | Cases | Lines hit | Main checks |
|---|---|---:|---:|---|
| 1 | [Vote](app/Services/VoteService.php) | [10](tests/Unit/Services/VoteServiceTest.php) | 11/11 | Same vote deletes, new or opposite vote uses updateOrCreate, form and numeric inputs, count keys |
| 1 | [TopicFollow](app/Services/TopicFollowService.php) | [5](tests/Unit/Services/TopicFollowServiceTest.php) | 5/5 | Attach, detach, repeated toggles, ordered calls |
| 1 | [Conversation](app/Services/ConversationService.php) | [7](tests/Unit/Services/ConversationServiceTest.php) | 7/7 | Self-message rule, sender/receiver selection, empty inbox, deduplication and order |
| 2 | [TopicBan](app/Services/TopicBanService.php) | [12](tests/Unit/Services/TopicBanServiceTest.php) | 18/18 | Strict admin role, moderator authority, issuer priority, duplicates and delete counts |
| 2 | [Notification](app/Services/NotificationService.php) | [12](tests/Unit/Services/NotificationServiceTest.php) | 19/19 | Independent comment flags, vote owners, message recipient and save counts |
| 3 | [Report](app/Services/ReportService.php) | [8](tests/Unit/Services/ReportServiceTest.php) | 22/22 | Per-user duplicate queries, whole-post versus comment targets and stored payloads |
| 3 | [Answer](app/Services/AnswerService.php) | [5](tests/Unit/Services/AnswerServiceTest.php) | 7/7 | Strict author identity, clearing existing answers before saving, repeated selection |
| 3 | [Admin](app/Services/AdminService.php) | [4](tests/Unit/Services/AdminServiceTest.php) | 8/8 | Existing and missing users, repeated promotion, member role on removal |

### State transitions and decision tables

The voting state table explains six cases in the vote dataset. Rows give the initial state. Cells give the expected final state.

| Current vote | Request upvote | Request downvote |
|---|---|---|
| None | Upvote | Downvote |
| Upvote | None | Downvote |
| Downvote | Upvote | None |

The unit tests simulate whether an identical vote exists. The HTTP tests verify database changes, other voters' records, and separate post and comment totals.

Ban checks depend on multiple inputs. The order matters because an unauthorized actor should never reach the duplicate lookup.

| Admin | Moderator for topic | Existing ban | Service outcome |
|---|---|---|---|
| No | No | Either | Unauthorized, skip duplicate lookup |
| Yes | Either | Yes | Duplicate, skip insert |
| No | Yes | Yes | Duplicate, skip insert |
| Yes | Either | No | Supply admin ID |
| No | Yes | No | Supply moderator record ID |

Notification rules differ. An accepted-answer author, a parent-comment author and a post owner may be the same person. The service evaluates independent conditions, updates all applicable read flags and saves once. The tests also check zero saves for unrelated users.

## 5. Assertions, fixtures and isolation

| Technique | Example in this project |
|---|---|
| Strict assertion | `expect($result)->toBe(true)` distinguishes a boolean from 1 or a string. |
| Fixture | `beforeEach` prepares fresh models and services. The [shared HTTP fixture](tests/Feature/Characterization/communityFixture.php) inserts Alice, Bob and Carol, topic 5, post 7 and comment 9. |
| Dataset | `->with([...])` runs one test definition against named rows. A failure identifies the input combination. |
| Stub | `andReturn(...)` controls a lookup, such as whether a report already exists. |
| Mock | `expects()`, `once()` and `shouldNotReceive()` verify which operations run or must be skipped. |
| Partial mock | Notification tests keep real model attributes and relations while intercepting `save()`. |
| Interaction order | Answer tests use `globally()->ordered()` across two doubles to check clearing before saving. |
| Dependency injection | A mock repository replaces real ban persistence in the unit tests. |
| Cleanup | `afterEach` closes Mockery so unsatisfied expectations fail and doubles do not carry into the next test. |
| Boundary analysis | HTTP cases exercise 255-character and 256-character report and ban reasons. |

The service suite uses in-memory objects and Mockery. The HTTP fixture inserts explicit rows for predictable IDs. Dedicated factory exercises, Laravel facade fakes, runtime patching, Gherkin BDD, browser automation and load tests are outside these milestones.

## 6. Characterization evidence and known defects

| File | Cases | Observable behavior |
|---|---:|---|
| [CommunityInteractionTest](tests/Feature/Characterization/CommunityInteractionTest.php) | 6 | JSON counts, bans before validation, membership, conversation redirects and menu order |
| [ModerationNotificationTest](tests/Feature/Characterization/ModerationNotificationTest.php) | 11 | Permission errors, duplicate bans, issuer fields, read flags, redirects and unknown notification types |
| [ReportAnswerAdminTest](tests/Feature/Characterization/ReportAnswerAdminTest.php) | 7 | Report payloads, repeat submissions, answer ownership and selection, admin access and role updates |

**DEF-001 — Administrator attribution is lost.** The service supplies `admin_id` for an admin who is also a moderator. [TopicBlockedUser](app/Models/TopicBlockedUser.php) omits that field from its mass-assignment list. The HTTP test verifies that the stored row has both issuer IDs null. The repository mock checks the incoming payload, which explains why the service test passes too.

**DEF-002 — Duplicate comment reports can be stored.** The duplicate lookup uses the route comment ID. The insert uses the submitted comment ID. In the isolated fixture, two requests for route comment 9 with submitted comment 10 create two rows. The HTTP test records that result. The service tests separately check the lookup and write arguments.

Both findings remain open under the course's behavior-preservation rule. Keep the observed result separate from the desired requirement when writing a defect report. Record the fixture, steps, expected behavior, actual behavior and evidence link. A green test documenting a defect does not mean it has been resolved.

## 7. Extending and troubleshooting

1. Select a behavior and identify the route in [routes/web.php](routes/web.php). Write a characterization case before changing the controller.
2. Run it against the existing code. Check status, response, relevant database rows and any operation that must be skipped.
3. Extract the smallest useful decision. Preserve comparison types, check order, identifiers and response messages.
4. Add a unit case covering the real service. Mock only external interactions. Include at least one rejection or boundary case when applicable.
5. Rerun both suites and regenerate combined coverage. Check that the new file appears in the report and review uncovered lines.

| Symptom | First check |
|---|---|
| Missing vendor/autoload.php | Run `composer install` with development dependencies. |
| No coverage driver | Check `php --ini`, the CLI build and the local DLL path. The runner loads the DLL only for its PHP process. |
| SQLite driver missing | Enable `pdo_sqlite` for CLI PHP or install the matching extension. |
| Unexpected database connection | Stop before running feature tests. Check the isolated environment and cached configuration path. |
| Mockery reports an unexpected call | Compare the exact method, arguments, types and call order with the original code. Check the HTTP result before changing the expectation. |
| Report missing after checkout | Run the combined script. Generated reports and the Xdebug binary are local artifacts. |

# Testing WHY? — a guide for new contributors

WHY? is a Laravel 12 discussion forum. Users follow topics, vote, send messages, and report content. Moderators manage bans, post authors select answers, and administrators manage roles. This guide covers the Software Testing and Quality Assurance (STQA) work completed in milestones 1–10.

**Start here.** The coverage script currently returns a failure for DEF-002 after writing the reports. Run `.\tests\coverage-services.ps1` from the repository root in PowerShell. Open the [combined HTML report](reports/combined/html/index.html), then read [the follow test](tests/Unit/Services/TopicFollowServiceTest.php) beside [its service](app/Services/TopicFollowService.php). The setup below explains what to install on a fresh checkout.

## Course Material Mapping

Use the chapter table to find a course topic. The directory tree shows how the tests run. **Chapter 3 spans both `Unit/` and `Feature/`** because some examples need Laravel's application environment and others work with plain PHP objects.

| Course material | What to study | Cases |
|---|---|---:|
| Chapter 2 — Unit Testing | [Service tests](tests/Unit/Services/) isolate business decisions using fixtures, datasets and assertions. The [coverage runner](tests/coverage-services.ps1) measures the eight services. | 63 |
| Chapter 3 — Test Doubles and Isolation | [Isolated doubles](tests/Unit/TestDoubles/), [factory and storage tests](tests/Feature/TestDoubles/) and [patching tests](tests/Feature/Patching/) show how to control data, replace dependencies and verify interactions. | 42 |
| Chapter 4 — Integration Testing with BDD | [Gherkin features](tests/BDD/features/) describe user behavior. PHP step definitions exercise Laravel routes, middleware, services and persistence together. | 37 |
| Supplementary regression testing | [HTTP characterization tests](tests/Feature/Characterization/) support Chapters 2 and 4 by checking behavior across refactoring and exposing the two open defects. | 24 |
| Web UI Automation | [Playwright authentication tests](tests/UI/specs/authentication.spec.ts) drive Chromium through real Laravel pages using the [Page Object Model](tests/UI/pages/auth.ts). | 10 |
| **Total** | **129 Pest cases, 37 Behat scenarios and 10 Playwright tests** | **176** |

Each case is counted once under its primary teaching topic. The totals exclude Laravel's starter tests and count each dataset or scenario example separately.

### Directory structure

~~~text
tests/
├── Unit/
│   ├── Services/                 Chapter 2 · Pest service tests
│   └── TestDoubles/              Chapter 3 · in-memory repository tests
│       └── Advanced/             Chapter 3 · dummies, stubs, spies and mocks
├── Feature/
│   ├── TestDoubles/              Chapter 3 · factories and fake uploads
│   ├── Patching/                 Chapter 3 · facade and container replacement
│   └── Characterization/         Supplementary · HTTP tests and shared fixture
├── Factories/                    Support · model generators and role fixture
├── Doubles/Fakes/                Support · in-memory ban repository
├── BDD/
│   ├── features/                 Chapter 4 · executable Gherkin scenarios
│   ├── *Context.php             Step definitions and shared hooks
│   ├── LaravelEnvironment.php   Laravel setup and database isolation
│   ├── behat.php                Suite configuration
│   └── report.php               Execution report runner
├── UI/
│   ├── specs/                   Executable Playwright browser tests
│   ├── pages/                   Page objects and locators
│   ├── fixtures/                Browser fixtures and account data
│   ├── support/                 Laravel UI server and database setup
│   └── playwright.config.ts     Browser, server and reporting settings
├── Pest.php                     Pest configuration
└── TestCase.php                 Laravel test base class
reports/                         Generated coverage and execution results
~~~

### Supporting implementations and executable tests

**Executable tests** define scenarios and expected results that Pest or Behat counts. **Supporting implementations** supply data, substitute dependencies or connect steps to application code. A helper can be reused across many cases without adding a case of its own.

| Teaching example | Supporting implementation | Executable test |
|---|---|---|
| Chapter 2 · vote transitions | [VoteService](app/Services/VoteService.php) is the production code under test. | [VoteServiceTest.php](tests/Unit/Services/VoteServiceTest.php) checks creating, switching and removing votes. |
| Chapter 3 · factories | [UserFactory.php](tests/Factories/UserFactory.php) builds member and administrator accounts. | [FactoryTest.php](tests/Feature/TestDoubles/FactoryTest.php) checks generated values and relationships. |
| Chapter 3 · custom fake | [InMemoryTopicBanRepository.php](tests/Doubles/Fakes/InMemoryTopicBanRepository.php) stores bans in arrays between service calls. | [InMemoryRepositoryTest.php](tests/Unit/TestDoubles/InMemoryRepositoryTest.php) checks creation, duplicate rejection, removal and re-banning. |
| Chapter 3 · Laravel fake | Laravel supplies the isolated disk through `Storage::fake('public')`. | [StorageFakeTest.php](tests/Feature/TestDoubles/StorageFakeTest.php) submits uploads and checks files, validation and database rows. |
| Chapter 4 · voting | [VotingContext.php](tests/BDD/VotingContext.php) implements voting steps and inherits setup from [FeatureContext.php](tests/BDD/FeatureContext.php). | [voting.feature](tests/BDD/features/voting.feature) defines the scenarios Behat runs. |

For **Chapter 3 patching**, compare [FacadePatchingTest.php](tests/Feature/Patching/FacadePatchingTest.php) with [ContainerPatchingTest.php](tests/Feature/Patching/ContainerPatchingTest.php). For advanced doubles, see [DummyTest.php](tests/Unit/TestDoubles/Advanced/DummyTest.php), [StubTest.php](tests/Unit/TestDoubles/Advanced/StubTest.php), [SpyTest.php](tests/Unit/TestDoubles/Advanced/SpyTest.php) and [MockExceptionTest.php](tests/Unit/TestDoubles/Advanced/MockExceptionTest.php).

Two similarly named paths use different runners. [Pest.php](tests/Pest.php) applies Laravel setup and database refresh to PHP tests under `tests/Feature/`. Behat reads `.feature` files under `tests/BDD/features/` and uses [its own configuration](tests/BDD/behat.php). Section 2 covers Pest commands. Sections 9–11 cover Behat and its reports.

## 1. What the results mean

**Pest regression suite — 126 passed, 3 failed, 0 errors, 0 skipped.** All 117 audited cases were retained and the 12 advanced test double cases passed. The three failures expose two defects. See [the full JUnit results](reports/combined/regression.xml) and section 6.

**Behat integration tests — 35 scenarios passed and 2 failed across 8 features.** Both failures reproduce the same open defects as Pest. [Open the execution report](reports/bdd/index.html) or see section 11 to regenerate it. The Pest totals and service coverage exclude Behat.

**Playwright authentication — 10 passed in Chromium.** [Open the browser report](reports/playwright/html/index.html) or see section 12. The three runners execute independently.

| Suite | Cases | Passed | Failed | Assertions |
|---|---:|---:|---:|---:|
| Service unit tests | 63 | 62 | 1 | 261 |
| HTTP tests in Characterization | 24 | 22 | 2 | 144 |
| Milestone 4 factories and fakes | 22 | 22 | 0 | 91 |
| Milestone 5 patching | 8 | 8 | 0 | 41 |
| Milestone 6 advanced test doubles | 12 | 12 | 0 | 31 |
| **Combined regression run** | **129** | **126** | **3** | **568** |

The current Pest pass rate is 97.67%. The original audit established a baseline of 114 passes and 3 failures. The shuffled Milestone 6 run reproduced those same failures and added 12 passes.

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

### Run the STQA regression suite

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
New-Item -ItemType Directory -Force reports/combined | Out-Null
php @phpOptions vendor/bin/pest tests/Feature/TestDoubles tests/Unit/TestDoubles tests/Feature/Characterization tests/Unit/Services tests/Feature/Patching --compact --order-by=random --random-order-seed=505 --log-junit reports/combined/regression.xml
~~~

The command returns exit code 1 on failures. To run just the four checks linked to the findings, use `php @phpOptions vendor/bin/pest tests/Feature/Characterization tests/Unit/Services --filter DEF-`. Milestone 4 requires CLI PHP GD for generated images. Check it with `php --ri gd`. SQLite must be available in the CLI PHP installation. These tests use Laravel's in-process HTTP client, migrations and seeded test rows. SQLite behavior may differ from a deployed MySQL database.

## 3. How the application was made testable

The original controllers combined request handling, business decisions and database work. Each of milestones 1–3 began with HTTP tests against the original implementation. Selected decisions then moved into services. The same HTTP tests ran again after extraction, followed by isolated service tests. A regression means an observed behavior changed. A defect means the behavior conflicts with an expected requirement. A characterization test can pass while documenting a defect.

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

The original characterization fixture uses fixed IDs. Milestone 4 adds generated data and two types of fakes. Milestone 5 demonstrates facade and container patching. Milestones 7 and 10 reuse the factories for Gherkin BDD and browser authentication. Load testing remains pending.

## 6. Audit of the 117 cases and open defects

| File | Cases | Observable behavior |
|---|---:|---|
| [CommunityInteractionTest](tests/Feature/Characterization/CommunityInteractionTest.php) | 6 | JSON counts, bans before validation, membership, conversation redirects and menu order |
| [ModerationNotificationTest](tests/Feature/Characterization/ModerationNotificationTest.php) | 11 | Permission errors, duplicate bans, issuer fields, read flags, redirects and unknown notification types |
| [ReportAnswerAdminTest](tests/Feature/Characterization/ReportAnswerAdminTest.php) | 7 | Report payloads, repeat submissions, answer ownership and selection, admin access and role updates |

### Scope and decisions

The directory name `Characterization` reflects the original refactoring baseline. Two HTTP cases now enforce intended outcomes. Both mismatched-ID rows in the ReportService dataset were also revised. All four cases use ordinary assertions.

The review covered 16 test files, counting each dataset row separately. The eight service suites were checked against the rules in section 4. The three HTTP suites were checked against routes, responses and database state. The three factory and fake suites and two patching suites were reviewed for simulated outcomes that might hide unwanted writes. A simulated rejection checks the caller's response. The HTTP cases independently verify persistence.

The strict identity checks, repeated answer selection, moderator priority rules and vote transitions were retained. No contrary requirement was found. The following requirements were inferred from application behavior and UI evidence because a separate acceptance specification was not supplied.

### DEF-001 — Administrator attribution is lost

**Requirement.** An administrator who also moderates a topic issues the ban as administrator, following the priority in [TopicBanService](app/Services/TopicBanService.php). The stored ban should retain that issuer.

**Observed.** In [ModerationNotificationTest](tests/Feature/Characterization/ModerationNotificationTest.php), user 1 bans user 3 from topic 5. The request succeeds. The database row contains null for both issuer fields instead of `admin_id = 1` and `moderator_id = null`. [TopicBlockedUser](app/Models/TopicBlockedUser.php) omits `admin_id` from its mass-assignment list. The service payload test passes before persistence. The HTTP assertion fails.

### DEF-002 — Conflicting IDs allow duplicate comment reports

**Requirement.** The [report form](resources/views/post.blade.php) sends the same comment ID in the route and body. The audit treats conflicting targets as invalid. Matching numeric strings and integers such as `'9'` and `9` represent the same target. For a mismatch the service should return false without creating a record. The HTTP case accepts status 400 or 422.

| Check | Expected | Observed |
|---|---|---|
| [HTTP](tests/Feature/Characterization/ReportAnswerAdminTest.php) | After reporting comment 10 normally, a second request with route 9 and body 10 must leave exactly one report. | **Fail.** Two rows exist. The count assertion fails before the status check. |
| [Service](tests/Unit/Services/ReportServiceTest.php), route 9 has no report | Reject body 10 without creation. | **Fail.** The service returns true. |
| Same service, route 9 already reported | Reject body 10 without creation. | **Pass.** The duplicate check rejects this request. This alone cannot establish ID validation. |

[ReportService](app/Services/ReportService.php) checks duplicates using the route ID and writes the submitted ID. The failures describe the same inconsistency at different layers. Both defects remain open. No production code was changed.

## 7. Milestone 4 — factories and fakes

A **factory** constructs input data. A **fake** performs a simplified version of a real operation and remembers its effects. A **mock** checks an interaction or supplies a programmed response. In these tests a factory creates a member, the fake disk holds their uploaded files, and a separate ban test uses a mock to answer a relationship query.

| Test file | Cases | Execution environment |
|---|---:|---|
| [FactoryTest](tests/Feature/TestDoubles/FactoryTest.php) | 10 | Laravel, generated models and SQLite |
| [StorageFakeTest](tests/Feature/TestDoubles/StorageFakeTest.php) | 8 | HTTP requests, SQLite and an isolated public disk |
| [InMemoryRepositoryTest](tests/Unit/TestDoubles/InMemoryRepositoryTest.php) | 4 | Real TopicBanService with an in-memory repository and a stubbed relationship |

To reproduce the 22 cases and 91 assertions, use the isolated PowerShell environment from section 2 and replace its last command with this one.

~~~powershell
php @phpOptions vendor/bin/pest tests/Feature/TestDoubles tests/Unit/TestDoubles/InMemoryRepositoryTest.php --compact
~~~

The four repository cases can also run independently with `php vendor/bin/pest tests/Unit/TestDoubles/InMemoryRepositoryTest.php`. The service coverage runner still measures only the original 63 service cases. Section 2 runs all 129 Pest cases, including the Advanced subdirectory.

### Building related records

The [role fixture](tests/Factories/roles.php) inserts the two known roles into the empty test database before each factory and upload case. Import the classes from `Tests\Factories` and call `::new()` directly. The original application factories and model traits are unchanged.

| Factory | Example uses |
|---|---|
| [UserFactory](tests/Factories/UserFactory.php) | Extends the existing user generator. `member()` selects role 1 and `admin()` selects role 2. |
| [GenreFactory](tests/Factories/GenreFactory.php) | Generates a named genre. |
| [TopicFactory](tests/Factories/TopicFactory.php) | Creates an owner and genre unless IDs are supplied. The topic name is its URL key. |
| [PostFactory](tests/Factories/PostFactory.php) | Creates a post with an author and topic. Use `withDescription('Text')` or `withoutDescription()`. |
| [PostCommentFactory](tests/Factories/PostCommentFactory.php) | `replyTo($parent)` keeps a reply on the same post. `markedAsAnswer()` sets the answer flag. |
| [UserVoteFactory](tests/Factories/UserVoteFactory.php) | `upvote()` and `downvote()` set an explicit direction without selecting random database rows. |
| [DirectMessageFactory](tests/Factories/DirectMessageFactory.php) | `read()` and `unread()` control the initial state. The tests exercise NotificationService with a sender and recipient. |
| [TopicBlockedUserFactory](tests/Factories/TopicBlockedUserFactory.php) | `byAdmin($userId)` takes a user ID. `byModerator($moderatorId)` takes a moderator record ID. Use existing IDs for the selected topic. |

~~~php
use Tests\Factories\PostFactory;
use Tests\Factories\TopicFactory;
use Tests\Factories\UserFactory;

$author = UserFactory::new()->member()->create();
$topic = TopicFactory::new()->create();
$post = PostFactory::new()->withoutDescription()->create([
    'author_id' => $author->id,
    'topic_id' => $topic->id,
]);
~~~

`make()` leaves the main model unsaved. Nested factories may still create related rows, so supply foreign keys when that matters. `create()` persists the model. `count(3)` builds a batch. Factory creation bypasses mass-assignment restrictions, so seeding an admin ban does not demonstrate that production code stores its issuer. DEF-001 remains covered separately by the characterization test.

### Testing uploads without touching user files

Each case calls `Storage::fake('public')` before submitting a request to `topics.posts.store`. Laravel redirects public-disk operations to a testing directory. It still writes files there. `UploadedFile::fake()->image(...)` generates the image and `size(...)` supplies the reported size for validation.

| Input | Verified result |
|---|---|
| No images, one PNG, four PNGs or one 4096 KB PNG | Successful redirect, correct post owner, exact file count and matching image paths in the database |
| Five images, a 4097 KB PNG or a GIF | Validation error on the expected field, no new posts, image records or files |
| Banned member submitting a JPG | Ban error with no posts, image records or files |

These are validation and persistence checks. Simulating a reported size does not measure upload speed or server request limits.

### Following a ban through multiple operations

[InMemoryTopicBanRepository](tests/Doubles/Fakes/InMemoryTopicBanRepository.php) overrides all five database-facing methods. It stores moderator IDs and bans by topic and user. Each case gets a new instance. The test exercises the real service through creation, duplicate rejection, removal and re-banning. For example, after a second ban attempt the test deletes the matching rows and checks that exactly one existed. A stub returning a fixed `true` could not demonstrate that state transition.

The service checks `moderatedTopics()` directly when unbanning. A Mockery relationship supplies that answer without querying SQLite. The fake models repository state only. The HTTP characterization tests remain responsible for verifying real SQL, Eloquent mass assignment and redirects.

## 8. Milestone 5 — patching Laravel dependencies

Patching temporarily changes what an application dependency returns or which object handles a call. The tests use Laravel's facade and container APIs. They leave PHP functions, production classes and application bindings on disk unchanged.

### Authentication facade

[FacadePatchingTest](tests/Feature/Patching/FacadePatchingTest.php) calls the real [AdminOnly middleware](app/Http/Middleware/AdminOnly.php) directly. It controls `Auth::check()` and `Auth::user()` with Mockery. No sign-in or persisted account is needed. For example, the JSON guest case sets the request's Accept header and supplies these expectations.

~~~php
Auth::shouldReceive('check')->once()->andReturnFalse();
Auth::shouldReceive('user')->never();
~~~

| Case | Controlled input | Verified behavior |
|---|---|---|
| PATCH-01 | Signed in, role 2 | The protected handler receives the same request and its response passes through. |
| PATCH-02 | Signed in, role 1 | Redirect to the dashboard with the admin warning. |
| PATCH-03 | Guest requesting JSON | HTTP 401 with the authentication error. |
| PATCH-04 | Browser guest | Redirect to the dashboard with the authentication warning. |

The three rejection cases fail if the protected handler runs. Both guest cases also forbid looking up a user. The test saves the original authentication manager in `beforeEach` and restores it with `Auth::swap()` in `afterEach`.

### Container replacement

[ContainerPatchingTest](tests/Feature/Patching/ContainerPatchingTest.php) sends HTTP requests using the [shared fixture](tests/Feature/Characterization/communityFixture.php). The test binds a replacement before Laravel resolves the controller. For example, this setup simulates an actor who does not moderate topic 5.

~~~php
$bans = Mockery::mock(TopicBanRepository::class);
$bans->expects()->isModerator('5', 1)->andReturnFalse();
$bans->shouldNotReceive('exists', 'create');
$this->instance(TopicBanRepository::class, $bans);
~~~

| Case | Replacement behavior | Verified result |
|---|---|---|
| PATCH-05 | Repository reports an existing ban | HTTP 400 with the duplicate-ban message and no creation call. |
| PATCH-06 | Repository recognizes moderator record 11 | HTTP 200 and one creation call with the exact target, reason and moderator ID. |
| PATCH-07 | Repository denies moderator status | HTTP 403 before a duplicate lookup or write. |
| PATCH-08 | ReportService returns false | HTTP 400 with the duplicate-post-report message. |

The first three cases run the real TopicBanService. The last isolates ReportController by replacing the service itself. Real validation and database lookups still run. Each case checks that the corresponding table stays empty, even when the replacement accepts a ban. Laravel tears down the test application after each case, discarding its container instances.

### Reproduce the run

Use the isolated SQLite environment in section 2, including `$phpOptions`. All eight cases live under Feature, so the Laravel test bootstrap and RefreshDatabase apply even when the middleware is called directly.

~~~powershell
php @phpOptions vendor/bin/pest tests/Feature/Patching --compact
~~~

The isolated run passed 8 cases with 41 assertions. Section 2 includes the shuffled regression command using seed 505. Section 1 lists the post-audit results.

## Milestone 6 — advanced test doubles and mock objects

Run these cases from the project root. They use the real service classes with in-memory objects and Mockery. They require neither SQLite nor a running web server.

~~~powershell
php vendor/bin/pest tests/Unit/TestDoubles/Advanced
~~~

The isolated run passed **12 cases with 31 assertions**. Each file closes Mockery after every case to verify outstanding expectations and release the doubles.

| Technique | Cases | What the tests demonstrate |
|---|---:|---|
| [Dummy objects](tests/Unit/TestDoubles/Advanced/DummyTest.php) | 2 | A non-author can be rejected without a populated answer candidate. Demoting a bound account needs no username lookup. |
| [Stubs](tests/Unit/TestDoubles/Advanced/StubTest.php) | 2 | A missing username prevents promotion. An existing ban produces a duplicate result for an authorized moderator. |
| [Spies](tests/Unit/TestDoubles/Advanced/SpyTest.php) | 4 | Inspect the administrator ban payload and the unban target. Verify that an unauthorized ban and a duplicate post report cause no insert. |
| [Exception mocks](tests/Unit/TestDoubles/Advanced/MockExceptionTest.php) | 4 | Simulate failures during ban creation, ban deletion, report creation and clearing an accepted answer. |

### How to read the tests

A dummy fills an unused argument. In the demotion case the constructor receives a dummy lookup model, while a separate partial mock stands in for the account being updated. A stub supplies the answer to a query. Its test checks the service's decision without requiring an exact call count.

A spy records calls so the test can ask what happened after the service returned. For example, the unban spy supplies a deletion count of one, then the test checks the returned result and the exact deletion arguments.

~~~php
$result = (new TopicBanService($bans))->unban($actor, 5, 3);
expect($result)->toBe('unbanned');
$bans->shouldHaveReceived('delete')->with(5, 3)->once();
~~~

The exception tests set expectations before the call. Mockery's `andThrow()` simulates an unavailable persistence operation. Pest checks the exception type and message. If clearing the previous answer fails, the new answer must remain unmarked and its `save()` method must never run. These cases exercise service-level failure paths. They do not establish how an HTTP client sees a database outage.

The administrator spy checks the issuer ID **sent to the repository**. DEF-001 checks what the database **actually stores**. The spy passes while the HTTP case still fails. Similarly, the duplicate post spy covers a normal post report, while DEF-002 concerns conflicting comment identifiers. Both defects remain open.

## 9. Milestone 7 — voting integration tests with Behat

Behavior-driven development (BDD) describes a rule through examples in the language of the user. Read the [Gherkin feature](tests/BDD/features/voting.feature) first. Each Given prepares a starting condition, When performs an action and Then verifies the outcome. Behat matches these sentences to PHP attributes in [VotingContext](tests/BDD/VotingContext.php).

### Run from the project root

Use `composer install` with development dependencies on a fresh checkout. The lockfile includes Behat 3.35.1. CLI PHP needs PDO SQLite. This PowerShell example loads the extension for the command only if needed.

~~~powershell
$phpOptions = @()
if (-not (php -m | Select-String '^pdo_sqlite$')) {
    $phpOptions = @('-d', 'extension=pdo_sqlite')
}
php @phpOptions vendor/bin/behat --config tests/BDD/behat.php --strict --format progress --no-colors --suite voting
~~~

Use `--format pretty` in place of `--format progress` to read the scenario steps. Append `--tags '@access'` to select the two permission checks. Strict mode treats pending and undefined steps as failures.

| Tag | Scenarios | Expected behavior |
|---|---:|---|
| @post | 6 | One Scenario Outline runs once per Examples row. A first vote creates a row, repeating the same direction removes it, and switching direction replaces it. |
| @comment | 1 | A comment downvote leaves the member's post upvote intact and returns comment totals. |
| @access | 2 | A guest receives 401 and a banned member receives 403. Neither creates a vote. |
| @validation | 1 | Missing direction produces 422 with an is_upvote validation error and no stored vote. |

### What runs for each scenario

1. [Behat configuration](tests/BDD/behat.php) registers the voting suite and supplies process-local test settings. Behat launches independently of phpunit.xml. Laravel's test teardown uses PHPUnit configuration, so the bootstrap initializes that configuration without loading a PHPUnit suite.
2. The BeforeScenario hook starts a [Laravel test environment](tests/BDD/LaravelEnvironment.php). Before migrations, a guard requires uncached testing configuration and SQLite `:memory:` with no database URL. If the guard fails, stop and check the active configuration. Keep the guard enabled.
3. The hook seeds roles. The Background creates a fresh post and comment using the Milestone 4 factories. Signed-in scenarios use Laravel's actingAs helper. Login and browser interactions are outside this suite.
4. The When step submits JSON to the real `posts.vote` route through Laravel's in-process HTTP kernel. Middleware, validation, [PostController](app/Http/Controllers/PostController.php), [VoteService](app/Services/VoteService.php) and Eloquent execute together. No running web server is required.
5. Success steps compare the exact JSON totals and query the member's stored vote for the target. Checking the complete list of directions catches an extra row even if the response looks correct. Rejection steps verify the response and an empty votes table.
6. The AfterScenario hook calls Laravel teardown. RefreshDatabase rolls back the transaction, including fixtures, before the next example.

The verified strict run passed 10 scenarios and 58 steps. The separate Pest rerun retained the three failures described in section 6. No voting rule or known defect was changed.

## 10. Milestone 8 — integration tests across the forum

Seven new features add 27 scenarios to the original 10 voting scenarios. Each row of a Scenario Outline counts as a separate scenario. The full strict run executed 190 steps, with 188 passing and 2 failing. No steps were skipped, pending or undefined.

| Feature and suite name | Step definitions | Behavior checked | Passed | Failed |
|---|---|---|---:|---:|
| [voting](tests/BDD/features/voting.feature) | [VotingContext](tests/BDD/VotingContext.php) | Cast, switch and remove votes, comment isolation, access and validation | 10 | 0 |
| [authentication](tests/BDD/features/authentication.feature) | [AuthenticationContext](tests/BDD/AuthenticationContext.php) | Username and email login, incorrect password, logout | 4 | 0 |
| [topic_follow](tests/BDD/features/topic_follow.feature) | [TopicContext](tests/BDD/TopicContext.php) | Follow, unfollow and guest rejection | 3 | 0 |
| [topic_ban](tests/BDD/features/topic_ban.feature) | [TopicContext](tests/BDD/TopicContext.php) | Moderator and administrator attribution, denied and duplicate bans, unban | 4 | 1 |
| [reporting](tests/BDD/features/reporting.feature) | [ReportContext](tests/BDD/ReportContext.php) | First and duplicate post and comment reports, conflicting identifiers | 4 | 1 |
| [accepted_answer](tests/BDD/features/accepted_answer.feature) | [AnswerContext](tests/BDD/AnswerContext.php) | Select and replace an answer, prevent changes by a non-author | 3 | 0 |
| [notifications](tests/BDD/features/notifications.feature) | [NotificationContext](tests/BDD/NotificationContext.php) | Read flags and destinations for accepted answers, replies, upvotes and direct messages | 4 | 0 |
| [administration](tests/BDD/features/administration.feature) | [AdminContext](tests/BDD/AdminContext.php) | Promotion, demotion and denied promotion | 3 | 0 |
| **Total** | | | **35** | **2** |

[FeatureContext](tests/BDD/FeatureContext.php) supplies the shared hooks, role fixtures, account setup and response status checks. Each suite uses its own feature path and inherits those steps through its context. The authentication suite submits credentials through the login endpoint. Other features typically use Laravel's `actingAs` helper to start with a signed-in user. All scenarios use the guarded SQLite environment from section 9. No browser or running server is needed.

### Run all scenarios or isolate a finding

Use the PowerShell `$phpOptions` setup in section 9. Run from the repository root. Quote tags in PowerShell so it passes the leading `@` to Behat.

~~~powershell
# Full strict run. A failing assertion produces a nonzero exit code.
php @phpOptions vendor/bin/behat --config tests/BDD/behat.php --strict --format progress --no-colors

# Reproduce both findings with the steps visible.
php @phpOptions vendor/bin/behat --config tests/BDD/behat.php --strict --tags '@defect' --format pretty

# Inspect one feature, including its defect scenario.
php @phpOptions vendor/bin/behat --config tests/BDD/behat.php --strict --suite reporting
~~~

### Reading the failures

- **DEF-001** (`@DEF-001`). The administrator also moderates the topic. The ban endpoint returns 200, but the saved record has a null administrator ID. The scenario compares it with the actual signed-in account ID.
- **DEF-002** (`@DEF-002`). After a valid report, the member resubmits the same payload with a different comment in the URL. The endpoint returns 200 and stores two reports. The scenario requires one report and a rejection status of 400 or 422. The count assertion fails first.

Both scenarios use normal assertions and run by default. Filtering on `@defect` reproduced exactly two failures in 11 steps. The other 35 scenarios passed independently. Together with the three Pest failures in section 1, these five failing checks describe two distinct defects.

## 11. Milestone 9 — BDD execution reports

Run this command from the repository root after installing Composer development dependencies. The [report runner](tests/BDD/report.php) uses the same CLI PHP executable for Behat and enables PDO SQLite in the child process if needed. PHP needs the PDO SQLite extension available, SimpleXML enabled and permission to launch a CLI process.

~~~powershell
php tests/BDD/report.php
~~~

The command runs every suite once in strict mode, including both scenarios tagged `@defect`. It writes a fresh set of files, checks scenario names and outcomes in JSON against JUnit, and checks the scenario total against the text transcript. It then publishes the reports and returns Behat's exit code. **A nonzero exit is expected while the two defects remain open.** Check the final verification message and the timestamp on the HTML page before relying on the files. An interrupted run can leave an earlier report in place.

| Output | Use |
|---|---|
| [HTML summary](reports/bdd/index.html) | Select **Show failures only** to isolate the failed assertions. Open **Step details** for the Gherkin transcript and example tables. |
| [Text transcript](reports/bdd/execution.txt) | Read scenario steps, PHP step definitions, example rows and failure messages. |
| [Behat JSON](reports/bdd/results.json) | Inspect per-scenario results, source locations, timings and failure details programmatically. |
| [JUnit directory](reports/bdd/junit/) | Eight XML files, one per suite. The two failures appear in [topic_ban.xml](reports/bdd/junit/topic_ban.xml) and [reporting.xml](reports/bdd/junit/reporting.xml). |

The verified run passed **35 of 37 scenarios (94.59%)** and **188 of 190 steps**. There were no skipped, pending or undefined scenarios. DEF-001 failed because the stored administrator ID was null. DEF-002 returned HTTP 200 and left two reports where one should remain. Sections 6 and 10 explain the intended behavior and reproduction steps.

The [HTML template](tests/BDD/report-view.php) embeds the scenario results and transcript. Keep the companion files beside the HTML page so its export links work offline. Generated files are ignored by Git. To share a snapshot, run the following after checking the results, then extract the archive and open `index.html`.

~~~powershell
Compress-Archive -Path reports/bdd/index.html,reports/bdd/execution.txt,reports/bdd/results.json,reports/bdd/junit -DestinationPath reports/bdd/WHY-BDD.zip -Force
~~~

## 12. Milestone 10 — Web UI Automation with Playwright

The [authentication specification](tests/UI/specs/authentication.spec.ts) drives a real headless Chromium browser. These tests cover form validation, JavaScript controls, redirects and session persistence. The verified run passed all 10 cases in 18.4 seconds, with no retries or skips. Firefox and WebKit are outside this milestone.

### Install and run

Start at the repository root with Composer development dependencies installed, Node.js and npm available, and PHP CLI with PDO SQLite. The verified setup used Node 22.18.0, PHP 8.4.2 and Playwright 1.66.1. The root npm dependencies build the application. The separate [UI package](tests/UI/package.json) supplies Playwright, TypeScript and browser fixtures.

~~~powershell
# Once on a fresh checkout
composer install
npm ci
npm --prefix tests/UI ci
Push-Location tests/UI
npx playwright install chromium --only-shell
Pop-Location

# Repeat from the root
npm --prefix tests/UI run typecheck
npm --prefix tests/UI test
~~~

Use `npm --prefix tests/UI test -- --grep UI-AUTH-07` for one case. The reports reflect the latest run, so rerun the complete suite before sharing results. For a visible browser, install full Chromium with `npx playwright install chromium` inside `tests/UI`, then add `-- --headed` to the test command.

### Page Object Model

[LoginPage, RegistrationPage and DashboardPage](tests/UI/pages/auth.ts) group locators and actions by page. For example, the registration page fills the form, selects Education through Tom Select and submits it. The dashboard page opens the account menu by hovering over the profile link. The [fixtures](tests/UI/fixtures/auth.ts) construct these objects for each test. Specs describe user journeys and reuse these actions.

| Case | User action and expected outcome |
|---|---|
| UI-AUTH-01 | Open login and verify usable account inputs, submit button and registration link. |
| UI-AUTH-02 | Sign in with a username and remain signed in after reloading the dashboard. |
| UI-AUTH-03 | Repeat the sign-in and reload check with an email address. |
| UI-AUTH-04 | Enter a wrong password, see the error dialog and verify that profile access redirects to login. |
| UI-AUTH-05 | Submit empty fields and check native required-field validation and focus. |
| UI-AUTH-06 | Reveal and hide the password while retaining its value. |
| UI-AUTH-07 | Register, verify automatic login, sign out and sign back in with the new account. |
| UI-AUTH-08 | Reuse an existing username with a fresh email and verify the duplicate warning. |
| UI-AUTH-09 | Submit mismatched passwords and verify the confirmation error. |
| UI-AUTH-10 | Log out through the account menu and verify that the protected profile redirects to login. |

### Isolation and evidence

- [Playwright configuration](tests/UI/playwright.config.ts) starts its own server at `http://127.0.0.1:8791`. Leave that port free. It builds the current Vite assets under `public/build/ui-tests/` and ignores the developer's `public/hot` file. No separate Vite or Laravel process is needed.
- [Server setup](tests/UI/support/server.php) creates a fresh SQLite file and compiled views in a randomly named directory under `tests/UI/.runtime/`. It checks the connection before migrations and seeds roles, Education and a test member. Laravel handles real form submissions, CSRF tokens and database sessions. Each test receives a fresh browser context. One worker shares the run's database across the ten cases. Generated run folders remain locally and are ignored by Git.
- The fixture serves the layouts' jQuery, SweetAlert2 and Tom Select URLs from npm packages locked in `tests/UI/package-lock.json`. This exercises the real widgets independently of CDN availability. Application endpoints are not mocked.
- Playwright writes [HTML](reports/playwright/html/index.html), [JUnit](reports/playwright/junit.xml) and [JSON](reports/playwright/results.json) reports. Failed tests retain screenshots, videos and traces under `reports/playwright/test-results/`. These may contain typed test credentials. Keep them local or review them before sharing.

## 13. Extending and troubleshooting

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

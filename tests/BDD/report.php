<?php

// Run Behat once. Publish the results even when a scenario fails.
chdir(dirname(__DIR__, 2));
$out = 'reports/bdd';
$work = $out.'/run-'.bin2hex(random_bytes(6));
if (!mkdir($work.'/junit', 0777, true)) {
    throw new RuntimeException('Could not create the report directory.');
}

$command = [PHP_BINARY];
if (!extension_loaded('pdo_sqlite')) {
    array_push($command, '-d', 'extension=pdo_sqlite');
}
array_push($command, 'vendor/bin/behat', '--config', 'tests/BDD/behat.php', '--strict', '--no-colors',
    '--format', 'progress', '--out', 'std',
    '--format', 'pretty', '--out', "$work/execution.txt",
    '--format', 'json', '--out', "$work/results.json",
    '--format', 'junit', '--out', "$work/junit");
$started = gmdate('Y-m-d H:i:s').' UTC';
$process = proc_open($command, [STDIN, STDOUT, STDERR], $pipes);
if (!is_resource($process)) {
    throw new RuntimeException('Could not start Behat.');
}
$status = proc_close($process);

$run = json_decode(file_get_contents("$work/results.json"), true, flags: JSON_THROW_ON_ERROR);
$transcript = file_get_contents("$work/execution.txt");
if (!preg_match('/^(\d+) scenarios? .*\R(\d+ steps? .*\))/m', $transcript, $summary)
    || !$run['tests'] || (int) $summary[1] !== $run['tests']) {
    throw new RuntimeException('Missing or inconsistent Behat totals.');
}

$counts = [];
$features = [];
$files = ['execution.txt', 'results.json'];
foreach ($run['suites'] as $suite) {
    $path = 'junit/'.$suite['name'].'.xml';
    $xml = simplexml_load_file("$work/$path");
    $cases = $xml->xpath('//testcase');
    $index = 0;
    foreach ($suite['features'] as $feature) {
        $features[] = $feature + ['xml' => $path];
        foreach ($feature['scenarios'] as $scenario) {
            $case = $cases[$index++] ?? null;
            $result = $scenario['status'];
            if ($case === null || (string) $case['name'] !== $scenario['name']
                || (string) $case['status'] !== $result) {
                throw new RuntimeException("JUnit and JSON disagree for $path.");
            }
            $counts[$result] = ($counts[$result] ?? 0) + 1;
        }
    }
    if ($index !== count($cases)) {
        throw new RuntimeException("Unexpected JUnit scenario count in $path.");
    }
    $files[] = $path;
}
if (array_sum($counts) !== $run['tests'] || ($counts['failed'] ?? 0) !== $run['failed']) {
    throw new RuntimeException('Inconsistent scenario counts.');
}

ob_start();
require __DIR__.'/report-view.php';
file_put_contents("$work/index.html", ob_get_clean());
$files[] = 'index.html';
if (!is_dir("$out/junit")) {
    mkdir("$out/junit");
}
foreach ($files as $file) {
    if (!rename("$work/$file", "$out/$file")) {
        throw new RuntimeException("Could not publish $file.");
    }
}
rmdir("$work/junit");
rmdir($work);
echo "Verified ".count($features)." features and ".$run['tests']." scenarios. Open $out/index.html".PHP_EOL;
exit($status);

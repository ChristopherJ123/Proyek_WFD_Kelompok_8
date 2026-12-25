<?php
$escape = static fn ($value) => htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$passed = $counts['passed'] ?? 0;
preg_match_all('/@(DEF-\d+).*\R\s*Scenario: (.+?)\s+#/u', $transcript, $tags);
$defects = array_combine($tags[2], $tags[1]);
?>
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>WHY? | Behat execution report</title>
<style>
*{box-sizing:border-box}body{margin:auto;padding:32px 5%;max-width:1140px;background:#f5f7fb;color:#172841;font:16px/1.5 system-ui}
header,section{background:white;border:1px solid #dbe2ed;border-radius:14px;margin:16px 0;padding:20px}
header{background:#142944;color:white}h1,h2,p{margin:0 0 8px}h1{font-size:clamp(24px,5vw,38px)}h2{font-size:20px}
header p{color:#d6e6f8}a{color:#245ba6;text-underline-offset:3px}nav{display:flex;gap:16px;flex-wrap:wrap}
article{padding:10px 0;border-top:1px solid #e4e9f1;display:grid;gap:4px 12px;grid-template-columns:6em 1fr auto}
.passed{color:#08654e}.failed,.failure{color:#aa2735}small{color:#51647d}
pre{white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.5 monospace;background:#f1f4fa;padding:12px}
article pre{grid-column:1/-1;background:#fff0ee;margin:4px 0}summary{cursor:pointer;font-weight:bold}
button{border:1px solid #b9c8df;padding:6px 12px;background:white;color:#19386a;border-radius:6px;cursor:pointer}
[hidden]{display:none}@media(max-width:600px){article{grid-template-columns:1fr}section{padding:12px}}
@media print{button,nav{display:none}article{break-inside:avoid}header{background:white;color:black}header p{color:black}}
</style>
<header>
<p>WHY? &nbsp; / &nbsp; STQA &nbsp; / &nbsp; BEHAT · STRICT</p>
<h1><?= $passed ?> of <?= $run['tests'] ?> scenarios passed</h1>
<p><?= number_format(100 * $passed / $run['tests'], 2) ?>% pass rate · <?= count($features) ?> features · <?= $run['failed'] ?> failed · <?= $run['skipped'] ?> skipped · <?= $run['pending'] ?> pending · <?= $run['undefined'] ?> undefined</p>
<p><?= $escape($summary[2]) ?> · <?= $run['time'] ?> s · <?= $started ?></p>
</header>
<nav><button id="filter">Show failures only</button><a href="#steps">Step details</a><a href="execution.txt">Text transcript</a><a href="results.json">JSON</a></nav>
<?php foreach ($features as $feature): ?>
<section class="feature">
<h2><?= $escape($feature['name']) ?></h2>
<p><small><?= $feature['tests'] ?> scenarios · <?= $feature['failed'] ?> failed · <?= $feature['time'] ?> s · <a href="<?= $escape($feature['xml']) ?>">JUnit XML</a></small></p>
<?php foreach ($feature['scenarios'] as $case): ?>
<article class="<?= $escape($case['status']) ?>">
<strong><?= $escape(ucfirst($case['status'])) ?></strong>
<div><?= $escape($case['name']) ?><br><small><?= $escape($defects[$case['name']] ?? '') ?> <?= $escape($case['file']) ?>:<?= $case['line'] ?></small></div>
<small><?= $case['time'] ?> s</small>
<?php foreach ($case['failures'] ?? [] as $failure): ?>
<pre class="failure"><?= $escape($failure['message']) ?></pre>
<?php endforeach ?>
</article>
<?php endforeach ?>
</section>
<?php endforeach ?>
<section><details id="steps"><summary>Gherkin steps, examples and assertion output</summary><pre><?= $escape($transcript) ?></pre></details></section>
<script>
const filter = document.querySelector('#filter');
let failedOnly = false;
filter.onclick = () => {
  failedOnly = !failedOnly;
  document.querySelectorAll('article').forEach(row => row.hidden = failedOnly && !row.classList.contains('failed'));
  document.querySelectorAll('.feature').forEach(group => group.hidden = !group.querySelector('article:not([hidden])'));
  filter.textContent = failedOnly ? 'Show all scenarios' : 'Show failures only';
};
document.querySelector('a[href="#steps"]').onclick = () => document.querySelector('#steps').open = true;
</script>
</html>

<?php
declare(strict_types=1);

require_once __DIR__ . '/api/bootstrap.php';
require_once __DIR__ . '/api/lib/default_dish_images.php';

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: public, max-age=300');

$dishId = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
if (!$dishId) {
    http_response_code(404);
    echo '<!doctype html><meta charset="utf-8"><title>Блюдо не найдено</title><p>Блюдо не найдено.</p>';
    exit;
}

$stmt = $pdo->prepare(
    'SELECT d.id, d.title, d.description, d.image, c.name AS category_name
     FROM dishes d
     LEFT JOIN categories c ON c.id = d.category_id
     WHERE d.id = ? AND d.is_available = 1
     LIMIT 1'
);
$stmt->execute([(int) $dishId]);
$dish = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$dish) {
    http_response_code(404);
    echo '<!doctype html><meta charset="utf-8"><title>Блюдо не найдено</title><p>Блюдо не найдено или больше недоступно.</p>';
    exit;
}

$dish = apply_default_dish_images([$dish])[0];
$imagePath = trim((string) ($dish['image'] ?? ''));
if (str_starts_with($imagePath, '//')) {
    $imageUrl = 'https:' . $imagePath;
} elseif (preg_match('~^https?://~i', $imagePath) === 1) {
    $imageUrl = $imagePath;
} else {
    $imageUrl = 'https://icook.com.ru/' . ltrim($imagePath, '/');
}

$shareUrl = 'https://icook.com.ru/share-dish.php?id=' . (int) $dish['id'];
$detailUrl = 'https://icook.com.ru/favorite-detail.html?type=dish&id=' . (int) $dish['id'];
$title = trim((string) ($dish['title'] ?? 'Блюдо'));
$description = trim(preg_replace('/\s+/u', ' ', strip_tags((string) ($dish['description'] ?? ''))) ?? '');
if ($description === '') {
    $description = 'Посмотрите блюдо «' . $title . '» в «Я готовлю — ты ешь!»';
}
$description = mb_substr($description, 0, 240, 'UTF-8');
$escape = static fn (string $value): string => htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$detailUrlJson = json_encode(
    $detailUrl,
    JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT
);
?>
<!doctype html>
<html lang="ru">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title><?= $escape($title) ?> — Я готовлю — ты ешь!</title>
    <meta name="description" content="<?= $escape($description) ?>">
    <link rel="canonical" href="<?= $escape($shareUrl) ?>">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Я готовлю — ты ешь!">
    <meta property="og:url" content="<?= $escape($shareUrl) ?>">
    <meta property="og:title" content="<?= $escape($title) ?>">
    <meta property="og:description" content="<?= $escape($description) ?>">
    <meta property="og:image" content="<?= $escape($imageUrl) ?>">
    <meta property="og:image:secure_url" content="<?= $escape($imageUrl) ?>">
    <meta property="og:image:alt" content="<?= $escape($title) ?>">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="<?= $escape($title) ?>">
    <meta name="twitter:description" content="<?= $escape($description) ?>">
    <meta name="twitter:image" content="<?= $escape($imageUrl) ?>">
    <script>window.location.replace(<?= $detailUrlJson ?>);</script>
</head>
<body>
    <p>Открываем блюдо «<?= $escape($title) ?>»…</p>
    <p><a href="<?= $escape($detailUrl) ?>">Перейти к подробному описанию</a></p>
</body>
</html>

<?php

use App\Models\Post;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\Factories\TopicBlockedUserFactory;
use Tests\Factories\TopicFactory;
use Tests\Factories\UserFactory;

beforeEach(require __DIR__.'/../../Factories/roles.php');

beforeEach(function () {
    Storage::fake('public');
    $this->topic = TopicFactory::new()->create(['name' => 'Testing']);
    $this->actor = UserFactory::new()->member()->create();
    $this->actingAs($this->actor);
    $this->url = route('topics.posts.store', $this->topic);
    $this->payload = ['title' => 'Upload test', 'description' => 'Example'];
});

it('stores the expected image files and their post links', function ($count, $size) {
    $payload = $this->payload;
    for ($i = 0; $i < $count; $i++) {
        $payload['images'][] = UploadedFile::fake()->image("photo-$i.png")->size($size);
    }

    $response = $this->post($this->url, $payload);
    $response->assertSessionHasNoErrors();
    $post = Post::sole();
    $response->assertRedirect(route('topics.posts.show', [$this->topic, $post]));
    expect($post->author_id)->toBe($this->actor->id)
        ->and(Storage::disk('public')->allFiles())->toHaveCount($count);
    $this->assertDatabaseCount('post_images', $count);
    for ($i = 0; $i < $count; $i++) {
        $path = "images/post_images/Testing_{$post->id}_$i.png";
        Storage::disk('public')->assertExists($path);
        $this->assertDatabaseHas('post_images', ['post_id' => $post->id, 'image_link' => $path]);
    }
})->with([
    'one image' => [1, 128],
    'four images' => [4, 128],
    '4096 KB inclusive' => [1, 4096],
    'no images field' => [0, 0],
]);

it('rejects invalid uploads without leaving files or records', function ($count, $size, $name, $error) {
    $payload = $this->payload;
    for ($i = 0; $i < $count; $i++) {
        $payload['images'][] = UploadedFile::fake()->image($name)->size($size);
    }

    $this->post($this->url, $payload)->assertSessionHasErrors($error);
    expect(Storage::disk('public')->allFiles())->toBeEmpty();
    $this->assertDatabaseCount('posts', 0);
    $this->assertDatabaseCount('post_images', 0);
})->with([
    'five images' => [5, 128, 'photo.png', 'images'],
    '4097 KB' => [1, 4097, 'photo.png', 'images.0'],
    'unsupported GIF extension' => [1, 128, 'photo.gif', 'images.0'],
]);

it('prevents a banned member from uploading an image', function () {
    $admin = UserFactory::new()->admin()->create();
    TopicBlockedUserFactory::new()->byAdmin($admin->id)->create([
        'user_id' => $this->actor->id, 'topic_id' => $this->topic->id,
    ]);

    $this->post($this->url, $this->payload + ['images' => [UploadedFile::fake()->image('photo.jpg')]])
        ->assertSessionHasErrors(['message' => 'You are banned from posting in this topic.']);
    expect(Storage::disk('public')->allFiles())->toBeEmpty();
    $this->assertDatabaseCount('posts', 0);
    $this->assertDatabaseCount('post_images', 0);
});

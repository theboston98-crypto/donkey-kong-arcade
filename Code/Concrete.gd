extends CharacterBody2D

func _physics_process(delta):
	velocity.y += 50 * 10 * delta
	move_and_slide()

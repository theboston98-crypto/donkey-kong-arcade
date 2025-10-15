extends CharacterBody2D

var SPEED = 530
var GRAVITY = 40
var frame = 0
var time_not_on_floor = 0
var fall = false

func _physics_process(delta):
	velocity.x = SPEED * 10 * delta
	
	if !is_on_floor():
		velocity.y += GRAVITY * 25 * delta
		time_not_on_floor += 0.04
		$Sprite.frame = 0
	if is_on_floor():
		velocity.y = -(GRAVITY * 30) * 10 * delta
		$Boing.play()
		$Timer.start()
		time_not_on_floor = 0
		frame = 1
	
	if time_not_on_floor > 1.1:
		if fall == false:
			fall = true
			$Fall.play()
		SPEED = 0
		velocity.y = clamp(velocity.y, 0, GRAVITY * 250 * delta)
	
	$Sprite.frame = frame
	
	move_and_slide()


func _on_timer_timeout():
	frame = 0


func _on_fall_finished():
	position.x = -17
	position.y = 64
	fall = false
	time_not_on_floor = 0
	SPEED = 530
	GRAVITY = 40
	frame = 0

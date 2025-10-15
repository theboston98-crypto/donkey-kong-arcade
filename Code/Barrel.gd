extends CharacterBody2D

@onready var Collision = $Collision
var direction = 1
var in_ladder = false
const speed = 45
var gravity = 12
var exploded = false
var counter = 0
var fallcounter = 0
@export var startbarrel = false

func _process(_delta):
	if startbarrel == false:
		if in_ladder == false:
			if exploded == false:
				velocity.x = speed * direction
				if !is_on_floor():
					velocity.y += gravity
					fallcounter += 0.1
				if is_on_floor():
					if fallcounter > 0.5:
						velocity.y = gravity * 6
						fallcounter = 0
			if exploded == false:
				$Sprite.play("default")
		else:
			if exploded == false:
				$Sprite.play("fall")
		
		if exploded == true:
			velocity = Vector2(0,0)
	else:
		gravity = 7.5
		velocity.x = 0
		if !is_on_floor():
			velocity.y += gravity / 2
		if is_on_floor():
			if counter < 5:
				if $Timer.time_left == 0:
					counter += 1
					velocity.y = -gravity * 5
					$Collision.set_deferred("disabled", true)
					$Timer.start()
			else:
				direction = -1
				startbarrel = false
		$Sprite.play("fall")
	
	var _mns = move_and_slide()


func _on_area_body_entered(body):
	if in_ladder == false:
		if !body.is_in_group("Mario"):
			if direction == 1:
				direction = -1
				velocity.x += -50
				velocity.y -= 10
			elif direction == -1:
				direction = 1
				velocity.x += 50
				velocity.y -= 10
		else:
			body.process_mode = Node.PROCESS_MODE_ALWAYS


func _on_area_ladder_area_entered(area):
	if area.name == "Ladder":
		var number = randi_range(0, 2)
		randomize()
		if number == 1 or Input.is_action_just_pressed("Left") or Input.is_action_just_pressed("Right"):
			in_ladder = true
			Collision.set_deferred("disabled", true)
			velocity.x = 0
			velocity.y = 60
			direction = direction * -1


func _on_area_ladder_area_exited(area):
	if area.name == "Ladder":
		in_ladder = false
		Collision.set_deferred("disabled", false)
		velocity.x = 0
		velocity.y = 0

func explode():
	process_mode = Node.PROCESS_MODE_ALWAYS
	get_tree().paused = true
	exploded = true
	$Explosion.play()
	$Sprite.play("explosion")


func _on_explosion_finished():
	get_tree().paused = false
	var point = preload("res://Scenes/Point.tscn").instantiate()
	get_parent().add_child(point)
	point.global_position = global_position
	point.sprite.frame = 2
	queue_free()


func _on_area_area_entered(area):
	if area.is_in_group("oilfirebarrel"):
		if self.is_in_group("barrel2"):
			var fireguy = preload("res://Scenes/FireGuy.tscn").instantiate()
			get_parent().add_child(fireguy)
			fireguy.global_position = area.global_position
			area.fire()
		queue_free()


func _on_timer_timeout():
	$Collision.set_deferred("disabled", false)

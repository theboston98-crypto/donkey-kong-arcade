extends CharacterBody2D

@onready var Collision = $Collision
@onready var Sprite = $Sprite

var direction = -1
var SPEED = 200
var GRAVITY = 20
var exploded = false
var in_ladder = false

func _physics_process(delta):
	if get_parent().has_node("Mario"):
		if get_parent().get_node("Mario").has_hammer == true:
			if exploded == false:
				$Sprite.animation = "hammer_default"
		else:
			$Sprite.animation = "default"
	
	if in_ladder == false:
		velocity.x = SPEED * direction * 10 * delta
		
		if !is_on_floor():
			velocity.y += GRAVITY * 10 * delta
		if is_on_floor():
			velocity.y = -(GRAVITY * 5) * 10 * delta
		
		if !$Ray2.is_colliding() and $Ray3.is_colliding() or $Ray2.is_colliding() and !$Ray3.is_colliding():
			velocity.x = direction * -1 * 100
			direction = direction * -1
			if direction == -1:
				$Sprite.flip_h = false
			if direction == 1:
				$Sprite.flip_h = true
		
		if is_on_wall():
			velocity.x = direction * -1 * 100
			direction = direction * -1
			if direction == -1:
				$Sprite.flip_h = false
			if direction == 1:
				$Sprite.flip_h = true
	
	move_and_slide()

func explode():
	process_mode = Node.PROCESS_MODE_ALWAYS
	SPEED = 0
	GRAVITY = 0
	velocity.x = 0
	velocity.y = 0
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


func _on_area_ladder_area_entered(area):
	if area.name == "Ladder":
		var number = randi_range(0, 2)
		randomize()
		if number == 1 or number == 0:
			in_ladder = true
			Collision.set_deferred("disabled", true)
			velocity.x = 0
			var number2 = randi_range(0, 2)
			randomize()
			if number2 == 0:
				position.y -= 2
				velocity.y = 30
				$AreaLadder/Collision2.set_deferred("disabled", true)
				$AreaLadder/Collision.set_deferred("disabled", false)
				$AreaLadder/Collision3.set_deferred("disabled", true)
			elif number2 == 1:
				velocity.y = -30
				$AreaLadder/Collision2.set_deferred("disabled", true)
				$AreaLadder/Collision.set_deferred("disabled", false)
				$AreaLadder/Collision3.set_deferred("disabled", true)
			else:
				velocity.y = -30
				$AreaLadder/Collision2.set_deferred("disabled", true)
				$AreaLadder/Collision.set_deferred("disabled", false)
				$AreaLadder/Collision3.set_deferred("disabled", true)


func _on_area_ladder_area_exited(area):
	if area.name == "Ladder":
		in_ladder = false
		Collision.set_deferred("disabled", false)
		velocity.x = 0
		velocity.y = 0
		$AreaLadder/Collision2.set_deferred("disabled", false)
		$AreaLadder/Collision.set_deferred("disabled", false)
		$AreaLadder/Collision3.set_deferred("disabled", false)

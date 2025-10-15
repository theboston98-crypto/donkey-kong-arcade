extends CharacterBody2D

enum states {idle, run, ladder, dead, can_ladder, ground, air, hit_floor}
var current_state = states.idle
var current_gstate = states.ground
const SPEED = 43
const LADDER_SPEED = 25
const GRAVITY = 3.2
const JUMP_FORCE = 70#*1.7

@onready var sprite = $Sprite
@onready var collision = $Collision
@onready var R1 = $R1
@onready var R2 = $R2
@onready var R3 = $R3
var animation = "default"
var can_go_in_ladder = false
@export var has_hammer = false
var hammer_going_to_dissapear = false
var fall_height = 0
var point_barrel = 0
var jumped = false
var hit_floor = false
var just_jumped = false

var time = 5000

func _ready():
	Engine.time_scale = 1
	Engine.max_fps = 100
	$Timer2.wait_time = $Timer2.wait_time / Global.lvl_difficulty
	if Global.lvl == 2:
		$Music.stop()
		$Music1.stop()
	if Global.lvl == 3:
		$Music.stop()
		$Music1.stop()

func _physics_process(_delta):
	if $HammerTime.time_left < 3:
		hammer_going_to_dissapear = true
	else:
		hammer_going_to_dissapear = false
	
	if $HammerTime.time_left < 10 and $HammerTime.time_left > 9.9:
		$GotHammer.play()
	
	if current_state != states.dead:
		
		if Global.lifes == 0:
			get_parent().get_node("Ui/Graphics/Life1").visible = false
			get_parent().get_node("Ui/Graphics/Life2").visible = false
			get_parent().get_node("Ui/Graphics/Life3").visible = false
			get_parent().get_node("Ui/Graphics/Life4").visible = false
			get_parent().get_node("Ui/Graphics/Life5").visible = false
		elif Global.lifes == 1:
			get_parent().get_node("Ui/Graphics/Life1").visible = true
			get_parent().get_node("Ui/Graphics/Life2").visible = false
			get_parent().get_node("Ui/Graphics/Life3").visible = false
			get_parent().get_node("Ui/Graphics/Life4").visible = false
			get_parent().get_node("Ui/Graphics/Life5").visible = false
		elif Global.lifes == 2:
			get_parent().get_node("Ui/Graphics/Life1").visible = true
			get_parent().get_node("Ui/Graphics/Life2").visible = true
			get_parent().get_node("Ui/Graphics/Life3").visible = false
			get_parent().get_node("Ui/Graphics/Life4").visible = false
			get_parent().get_node("Ui/Graphics/Life5").visible = false
		elif Global.lifes == 3:
			get_parent().get_node("Ui/Graphics/Life1").visible = true
			get_parent().get_node("Ui/Graphics/Life2").visible = true
			get_parent().get_node("Ui/Graphics/Life3").visible = true
			get_parent().get_node("Ui/Graphics/Life4").visible = false
			get_parent().get_node("Ui/Graphics/Life5").visible = false
		elif Global.lifes == 4:
			get_parent().get_node("Ui/Graphics/Life1").visible = true
			get_parent().get_node("Ui/Graphics/Life2").visible = true
			get_parent().get_node("Ui/Graphics/Life3").visible = true
			get_parent().get_node("Ui/Graphics/Life4").visible = true
			get_parent().get_node("Ui/Graphics/Life5").visible = false
		elif Global.lifes >= 5:
			get_parent().get_node("Ui/Graphics/Life1").visible = true
			get_parent().get_node("Ui/Graphics/Life2").visible = true
			get_parent().get_node("Ui/Graphics/Life3").visible = true
			get_parent().get_node("Ui/Graphics/Life4").visible = true
			get_parent().get_node("Ui/Graphics/Life5").visible = true
		
		if is_on_floor() and current_state != states.ladder and current_state != states.can_ladder and current_state != states.hit_floor:
			$WalkLadder.volume_db = -80
			velocity.y = 0.1
			if Input.is_action_pressed("Right"):
				velocity.x = SPEED
				sprite.flip_h = false
				if has_hammer == true:
					if hammer_going_to_dissapear == true:
						animation = "hammer_run2"
					else:
						animation = "hammer_run"
				else:
					animation = "run"
				$Walk.volume_db = -5
				current_state = states.run
			elif Input.is_action_pressed("Left"):
				velocity.x = -SPEED
				sprite.flip_h = true
				if has_hammer == true:
					if hammer_going_to_dissapear == true:
						animation = "hammer_run2"
					else:
						animation = "hammer_run"
				else:
					animation = "run"
				$Walk.volume_db = -5
				current_state = states.run
			else:
				velocity.x = 0
				if has_hammer == true:
					if hammer_going_to_dissapear == true:
						animation = "hammer_idle2"
					else:
						animation = "hammer_idle"
				else:
					animation = "default"
				$Walk.volume_db = -80
				current_state = states.idle
			if has_hammer == false:
				if Input.is_action_just_pressed("Jump"):
					velocity.y = -JUMP_FORCE
					$Jump.play()
					$Walk.volume_db = -80
					just_jumped = true
		
		#GO UP/DOWN LADDER
		if has_hammer == false:
			if can_go_in_ladder == true:
				if Input.is_action_just_pressed("Up") and is_on_floor():
					current_state = states.ladder
					current_gstate = states.ladder
					velocity.x = 0
					velocity.y = 0
					position.x = snapped(position.x, 2)
				if Input.is_action_just_pressed("Down") and is_on_floor():
					current_state = states.ladder
					current_gstate = states.ladder
					velocity.x = 0
					velocity.y = 0
					position.x = snapped(position.x, 2)
		
		#IF CAN GET OFF LADDER
		if can_go_in_ladder == false:
			if current_state == states.ladder:
				current_state = states.can_ladder
				current_gstate = states.ground
				velocity.x = 0
				velocity.y = 0
		
		#LADDER STATE
		if current_state == states.ladder and has_hammer == false:
			velocity.x = 0
			$Walk.volume_db = -80
			$Hitbox/Collision.shape.height = 10.38
			if Input.is_action_pressed("Up"):
				velocity.y = -LADDER_SPEED
				if !R1.is_colliding() and !R2.is_colliding() and !R3.is_colliding():
					animation = "climbing"
				sprite.speed_scale = 1
				$WalkLadder.volume_db = -5
			elif Input.is_action_pressed("Down"):
				velocity.y = LADDER_SPEED
				if !R1.is_colliding() and !R2.is_colliding() and !R3.is_colliding():
					animation = "climbing"
				sprite.speed_scale = 1
				$WalkLadder.volume_db = -5
			else:
				velocity.y = 0
				if !R1.is_colliding() and !R2.is_colliding() and !R3.is_colliding():
					animation = "climbing"
				sprite.speed_scale = 0
				$WalkLadder.volume_db = -80
			
			if R3.is_colliding():
				animation = "climb1"
			if R2.is_colliding():
				animation = "climb2"
			if R1.is_colliding():
				animation = "climb3"
			collision.set_deferred("disabled", true)
			sprite.flip_h = false
		else:
			collision.set_deferred("disabled", false)
			sprite.speed_scale = 1
			$Hitbox/Collision.shape.height = 17.15
		
		if current_gstate == states.ladder and current_state == states.idle and velocity.y == -25 and !is_on_floor():
			current_gstate = states.ground
		
		#CAN GET OFF LADDER
		if current_state == states.can_ladder:
			$WalkLadder.volume_db = -80
			animation = "climb3"
			if $R5.is_colliding():
				if Input.is_action_just_pressed("Left") or Input.is_action_pressed("Left"):
					current_state = states.idle
					current_gstate = states.ground
				elif Input.is_action_just_pressed("Right") or Input.is_action_pressed("Right"):
					current_state = states.idle
					current_gstate = states.ground
				if Input.is_action_pressed("Jump"):
					current_state = states.run
					current_gstate = states.air
					velocity.y -= JUMP_FORCE
					$Jump.play()
			if Input.is_action_just_pressed("Up"):
				if R1.is_colliding():
					current_state = states.ladder
					current_gstate = states.ladder
					velocity.y = -LADDER_SPEED
			elif Input.is_action_just_pressed("Down"):
				current_state = states.ladder
				current_gstate = states.ladder
				velocity.y = LADDER_SPEED
		
		if !is_on_floor():
			if current_gstate != states.ladder and current_state != states.can_ladder:
				velocity.y += GRAVITY
				if has_hammer == true:
					animation = "hammer_run"
				else:
					animation = "jump"
				if $Jump.playing == false and $Walk.volume_db == -5:#just_jumped == false:
					velocity.x = 0
				jumped = true
				current_gstate = states.air
		else:
			if current_gstate != states.ladder:
				if jumped == true:
					current_state = states.hit_floor
				current_gstate = states.ground
		
		#HIT FLOOR ANIMATION, THIS IS FOR THE FALL DAMAGE
		if current_state == states.hit_floor:
			animation = "fall"
			velocity.x = 0
			if hit_floor == false:
				hit_floor = true
				$HitFloorTimer.start()
		
		sprite.play(animation)
	else:
		process_mode = Node.PROCESS_MODE_ALWAYS
		velocity.x = 0
		velocity.y = 0
		$Walk.volume_db = -80
	
	if !is_on_floor():
		if current_state != states.ladder:
			fall_height = velocity.y
			if fall_height > 85:
				if $Fall.playing == false:
					$Fall.play()
	else:
		if fall_height > 85:
			die()
		fall_height = 0
	
	if has_hammer == true:
		$HammerArea/Collision.set_deferred("disabled", false)
		if animation == "hammer_run" or animation == "hammer_run2":
			if sprite.frame == 1 or sprite.frame == 3 or sprite.frame == 5 or sprite.frame == 7:
				if sprite.flip_h == false:
					$HammerArea.rotation_degrees = 90
				else:
					$HammerArea.rotation_degrees = -90
			else:
				$HammerArea.rotation_degrees = 0
		elif animation == "hammer_idle" or animation == "hammer_idle2":
			if sprite.frame == 1:
				if sprite.flip_h == false:
					$HammerArea.rotation_degrees = 90
				else:
					$HammerArea.rotation_degrees = -90
			else:
				$HammerArea.rotation_degrees = 0
	
	if sprite.frame == 18:
		get_tree().paused = false
		get_tree().change_scene_to_file("res://Levels/how_high.tscn")
	
	get_parent().get_node("Ui/Graphics/Points").text = str(Global.points)
	
	var _mns = move_and_slide()

func _on_ladder_detection_area_entered(area):
	if area.name == "Ladder":
		can_go_in_ladder = true

func _on_ladder_detection_area_exited(area):
	if area.name == "Ladder":
		can_go_in_ladder = false

func _on_hitbox_body_entered(body):
	if body.is_in_group("barrel"):
		process_mode = Node.PROCESS_MODE_ALWAYS
		die()
	if body.is_in_group("killzone"):
		process_mode = Node.PROCESS_MODE_ALWAYS
		die()

func _on_hitbox_area_entered(area):
	if area.get_parent().is_in_group("barrel"):
		process_mode = Node.PROCESS_MODE_ALWAYS
		die()
	if area.is_in_group("kill_zone"):
		process_mode = Node.PROCESS_MODE_ALWAYS
		die()
	if area.is_in_group("pauline"):
		get_tree().paused = true
		area.get_parent().Heart.visible = true
		area.get_parent().Help.visible = false
		area.get_parent().Win.play()
		Global.time_left = time
		area.get_parent().process_mode = Node.PROCESS_MODE_ALWAYS
		queue_free()
	if area.is_in_group("hammer"):
		area.queue_free()
		has_hammer = true
		$Hammer.play()
		$HammerTime.start()
		$Music.stop()
		$Music1.stop()

func die():
	process_mode = Node.PROCESS_MODE_ALWAYS
	$Music1.stop()
	$Music.stop()
	$Hammer.stop()
	$Timer2.stop()
	$Die.play()
	Global.lifes -= 1
	$HitFloorTimer.stop()
	has_hammer = false
	current_state = states.dead
	current_gstate = states.ground
	can_go_in_ladder = false
	sprite.play("death")
	get_tree().paused = true
	
	if Global.lifes <= 0:
		call_deferred("_game_over")

func _on_hammer_area_area_entered(area):
	if area.get_parent().is_in_group("barrel"):
		area.get_parent().explode()
	if area.is_in_group("fireguy"):
		area.get_parent().explode()


func _on_hammer_time_timeout():
	has_hammer = false
	hammer_going_to_dissapear = false
	if Global.lvl == 1:
		$Music.play()
	$Hammer.stop()
	$HammerArea/Collision.set_deferred("disabled", true)


func _on_area_points_body_entered(body):
	if body.is_in_group("barrel"):
		if body.in_ladder == false:
			if current_state != states.ladder:
				var point = preload("res://Scenes/Point.tscn").instantiate()
				get_parent().add_child(point)
				if point_barrel == 1:
					point.sprite.frame = 0
				elif point_barrel == 2:
					point.sprite.frame = 1
				point.position = $AreaPoints.global_position

func _on_area_points_area_entered(area):
	if area.get_parent().is_in_group("barrel"):
		if area.get_parent().in_ladder == false:
			if current_state != states.ladder:
				var point = preload("res://Scenes/Point.tscn").instantiate()
				get_parent().add_child(point)
				if point_barrel == 1:
					point.sprite.frame = 0
				elif point_barrel == 2:
					point.sprite.frame = 1
				point.position = $AreaPoints.global_position
	if area.is_in_group("fireguy"):
		if area.get_parent().in_ladder == false:
			if current_state != states.ladder:
				var point = preload("res://Scenes/Point.tscn").instantiate()
				get_parent().add_child(point)
				point.sprite.frame = 1
				point.position = $AreaPoints.global_position

var already = false

func _on_area_barrel_points_area_entered(area):
	if area.get_parent().is_in_group("barrel"):
		if already == false:
			point_barrel += 2.5
			point_barrel = point_barrel - 1.5
			already = true
			if current_state == states.run:
				$Timer.wait_time = 0.1
			else:
				$Timer.wait_time = 0.2
			$Timer.start()


func _on_area_barrel_points_area_exited(area):
	if area.get_parent().is_in_group("barrel"):
		if point_barrel > 0:
			point_barrel -= 1

func _on_music_finished():
	$Music1.play()


func _on_timer_timeout():
	already = false


func _on_hit_floor_timer_timeout():
	hit_floor = false
	jumped = false
	current_state = states.idle


func _on_timer_2_timeout():
	get_parent().get_node("Ui/Graphics/Time").text = str(time)
	time -= 100

func _game_over():
	# Submit score to JavaScript
	Global.submit_score_to_web(Global.points, Global.lvl)
	
	# Wait a bit and then restart the game
	await get_tree().create_timer(3.0).timeout
	_restart_game()

func _restart_game():
	# Reset global variables
	Global.lvl = 1
	Global.points = 0
	Global.lifes = 3
	Global.time_left = 5000
	Global.lvl_difficulty = 1
	
	# Reload the scene
	get_tree().paused = false
	get_tree().reload_current_scene()

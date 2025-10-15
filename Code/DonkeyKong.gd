extends Node2D

var barrel_spawn = false
var bang_chest = false
var number

func _process(_delta):
	if $Sprite.animation == "default":
		if $Sprite.frame == 3:
			if barrel_spawn == false:
				number = randi_range(0, 3)
				randomize()
				if number == 0:
					var barrel = preload("res://Scenes/Barrel.tscn").instantiate()
					get_parent().add_child(barrel)
					barrel.position = position
					barrel_spawn = true
					$Timer.start()
				if number == 1:
					var barrel = preload("res://Scenes/Barrel.tscn").instantiate()
					get_parent().add_child(barrel)
					barrel.position = position
					barrel_spawn = true
					$Timer.start()
				if number == 2:
					var barrel = preload("res://Scenes/Barrel2.tscn").instantiate()
					get_parent().add_child(barrel)
					barrel.position = position
					barrel_spawn = true
					$Timer.start()
		if $Sprite.frame == 0:
			if bang_chest == false:
				bang_chest = true
				$Timer.start()
				number = randi_range(0, 3)
				randomize()
				if number == 0:
					$Sprite.play("bang")
				if number == 1:
					$Sprite.play("default")
	if $Sprite.animation == "bang":
		if $Sprite.frame > 4:
			$Sprite.play("default")

func _on_timer_timeout():
	barrel_spawn = false
	bang_chest = false

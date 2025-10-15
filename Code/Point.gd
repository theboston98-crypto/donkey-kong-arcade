extends Node2D

@onready var sprite = $Sprite
@onready var timer = $Timer

func _process(_delta):
	for point in get_parent().get_children():
		if point != self:
			if point.is_in_group("Point"):
				if point != self:
					if point.timer.time_left < $Timer.time_left:
						point.queue_free()
					else:
						queue_free()

func _on_sfx_finished():
	queue_free()


func _on_timer_2_timeout():
	if sprite.frame == 0:
		Global.points += 100
	if sprite.frame == 1:
		Global.points += 300
	if sprite.frame == 2:
		Global.points += 500
	if sprite.frame == 3:
		Global.points += 800

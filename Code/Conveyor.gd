extends StaticBody2D

func _ready():
	randomize()
	var number = randi_range(0, 1)
	if number == 0:
		constant_linear_velocity.x = 25
	if number == 1:
			constant_linear_velocity.x = -25

func _on_timer_timeout():
	randomize()
	var number = randi_range(0, 3)
	if number == 0:
		constant_linear_velocity.x = -25
	if number == 2:
		constant_linear_velocity.x = 25

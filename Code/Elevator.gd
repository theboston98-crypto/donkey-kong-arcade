extends Node2D

@export var up = true

func _ready():
	if up == true:
		$Animation.play("Up")
	else:
		$Animation.play("Down")

extends Node2D

@onready var Heart = $Heart
@onready var Win = $Win
@onready var Help = $Help

func _physics_process(_delta):
	if Heart.visible == true:
		$Sprite.animation = "win"
		$Sprite.stop()

func _on_win_finished():
	get_tree().paused = false
	get_tree().paused = false
	Global.lvl += 1
	Global.points += Global.time_left
	get_tree().change_scene_to_file("res://Levels/how_high.tscn")

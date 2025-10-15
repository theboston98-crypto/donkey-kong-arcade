extends Node2D

var won = false

func _ready():
	if Global.lifes == 0:
		get_node("Ui/Graphics/Life1").visible = false
		get_node("Ui/Graphics/Life2").visible = false
		get_node("Ui/Graphics/Life3").visible = false
		get_node("Ui/Graphics/Life4").visible = false
		get_node("Ui/Graphics/Life5").visible = false
	elif Global.lifes == 1:
		get_node("Ui/Graphics/Life1").visible = true
		get_node("Ui/Graphics/Life2").visible = false
		get_node("Ui/Graphics/Life3").visible = false
		get_node("Ui/Graphics/Life4").visible = false
		get_node("Ui/Graphics/Life5").visible = false
	elif Global.lifes == 2:
		get_node("Ui/Graphics/Life1").visible = true
		get_node("Ui/Graphics/Life2").visible = true
		get_node("Ui/Graphics/Life3").visible = false
		get_node("Ui/Graphics/Life4").visible = false
		get_node("Ui/Graphics/Life5").visible = false
	elif Global.lifes == 3:
		get_node("Ui/Graphics/Life1").visible = true
		get_node("Ui/Graphics/Life2").visible = true
		get_node("Ui/Graphics/Life3").visible = true
		get_node("Ui/Graphics/Life4").visible = false
		get_node("Ui/Graphics/Life5").visible = false
	elif Global.lifes == 4:
		get_node("Ui/Graphics/Life1").visible = true
		get_node("Ui/Graphics/Life2").visible = true
		get_node("Ui/Graphics/Life3").visible = true
		get_node("Ui/Graphics/Life4").visible = true
		get_node("Ui/Graphics/Life5").visible = false
	elif Global.lifes >= 5:
		get_node("Ui/Graphics/Life1").visible = true
		get_node("Ui/Graphics/Life2").visible = true
		get_node("Ui/Graphics/Life3").visible = true
		get_node("Ui/Graphics/Life4").visible = true
		get_node("Ui/Graphics/Life5").visible = true
	$Ui/Graphics/Points.text = str(Global.points)
	if Global.lvl == 2:
		$C1.visible = false
	if Global.lvl == 3:
		$C2.visible = false
	if Global.lvl == 4:
		$C3.visible = false

func _on_sfx_finished():
	print(Global.lvl)
	if Global.lvl == 1:
		get_tree().change_scene_to_file("res://Levels/Level_1.tscn")
	if Global.lvl == 2:
		get_tree().change_scene_to_file("res://Levels/Level_2.tscn")
	if Global.lvl == 3:
		get_tree().change_scene_to_file("res://Levels/Level_3.tscn")

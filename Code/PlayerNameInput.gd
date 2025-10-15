extends Control

signal name_submitted(player_name: String)

@onready var line_edit = $VBoxContainer/LineEdit
@onready var submit_button = $VBoxContainer/SubmitButton
@onready var label = $VBoxContainer/Label

var final_score: int
var final_level: int

func _ready():
	submit_button.pressed.connect(_on_submit_pressed)
	line_edit.text_submitted.connect(_on_text_submitted)
	
func show_input(score: int, level: int):
	final_score = score
	final_level = level
	label.text = "Game Over!\nFinal Score: " + str(score) + "\nLevel Reached: " + str(level) + "\n\nEnter your name:"
	show()
	line_edit.grab_focus()

func _on_submit_pressed():
	_submit_name()

func _on_text_submitted(text: String):
	_submit_name()

func _submit_name():
	var player_name = line_edit.text.strip_edges()
	if player_name.length() > 0:
		Global.player_name = player_name
		name_submitted.emit(player_name)
		hide()
	else:
		label.text = "Please enter a valid name!"
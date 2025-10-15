extends Control

@onready var leaderboard_list = $VBoxContainer/ScrollContainer/LeaderboardList
@onready var close_button = $VBoxContainer/CloseButton
@onready var title_label = $VBoxContainer/TitleLabel

func _ready():
	close_button.pressed.connect(_on_close_pressed)
	hide()

func show_leaderboard():
	_update_leaderboard_display()
	show()

func _update_leaderboard_display():
	for child in leaderboard_list.get_children():
		child.queue_free()
	
	if Global.leaderboard_data.size() == 0:
		var no_data_label = Label.new()
		no_data_label.text = "No scores yet! Be the first!"
		no_data_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		leaderboard_list.add_child(no_data_label)
		return
	
	for i in range(min(10, Global.leaderboard_data.size())):
		var entry = Global.leaderboard_data[i]
		var entry_label = Label.new()
		entry_label.text = str(i + 1) + ". " + entry.player_name + " - " + str(entry.score) + " (Level " + str(entry.level_reached) + ")"
		entry_label.add_theme_font_size_override("font_size", 12)
		leaderboard_list.add_child(entry_label)

func _on_close_pressed():
	hide()
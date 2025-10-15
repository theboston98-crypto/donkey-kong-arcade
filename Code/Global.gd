extends Node

var lvl = 1
var points = 0
var lifes = 3
var time_left = 5000
var lvl_difficulty = 1

var player_name = ""
var leaderboard_data = []
var api_url = "http://localhost:3000/api"

func _ready():
	# Get player name from JavaScript when game is ready
	if OS.has_feature("web"):
		_get_player_name_from_js()

func _get_player_name_from_js():
	# This function will be called by JavaScript to pass the player name
	pass

func submit_score_to_web(score: int, level: int):
	if OS.has_feature("web"):
		# Call JavaScript function to submit score
		var script = "if (window.submitScore) { window.submitScore(%d, %d); }" % [score, level]
		JavaScriptBridge.eval(script)

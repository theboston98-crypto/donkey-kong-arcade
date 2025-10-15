extends Node

signal score_submitted
signal leaderboard_loaded

var http_request: HTTPRequest

func _ready():
	http_request = HTTPRequest.new()
	add_child(http_request)
	http_request.request_completed.connect(_on_request_completed)

func submit_score(player_name: String, score: int, level: int):
	var headers = ["Content-Type: application/json"]
	var body = JSON.stringify({
		"player_name": player_name,
		"score": score,
		"level_reached": level,
		"timestamp": Time.get_unix_time_from_system()
	})
	
	var error = http_request.request(Global.api_url + "/scores", headers, HTTPClient.METHOD_POST, body)
	if error != OK:
		print("Error submitting score: ", error)

func get_leaderboard():
	var error = http_request.request(Global.api_url + "/leaderboard")
	if error != OK:
		print("Error getting leaderboard: ", error)

func _on_request_completed(result: int, response_code: int, headers: PackedStringArray, body: PackedByteArray):
	if response_code == 200 or response_code == 201:
		var json = JSON.new()
		var parse_result = json.parse(body.get_string_from_utf8())
		
		if parse_result == OK:
			var data = json.data
			if data.has("leaderboard"):
				Global.leaderboard_data = data.leaderboard
				leaderboard_loaded.emit()
			else:
				score_submitted.emit()
		else:
			print("Error parsing JSON response")
	else:
		print("HTTP request failed with code: ", response_code)
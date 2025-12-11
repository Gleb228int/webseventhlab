<?php
header('Content-Type: application/json');

$logFileImmediate = 'logs_immediate.json';

$input = json_decode(file_get_contents('php://input'), true);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (isset($input['action'])) {
        
        if ($input['action'] === 'save_immediate') {
            $currentData = file_exists($logFileImmediate) ? json_decode(file_get_contents($logFileImmediate), true) : [];
            
            $serverTime = microtime(true);
            $dateTime = DateTime::createFromFormat('U.u', $serverTime);
            if (!$dateTime) $dateTime = new DateTime(); 
            
            $record = [
                'id' => $input['id'],
                'event' => $input['event'],
                'server_time' => $dateTime->format("Y-m-d H:i:s.u"),
                'client_sent_time' => $input['client_time']
            ];
            
            $currentData[] = $record;
            file_put_contents($logFileImmediate, json_encode($currentData));
            
            echo json_encode(['status' => 'success', 'server_time' => $record['server_time']]);
            exit;
        }

        if ($input['action'] === 'clear_logs') {
            file_put_contents($logFileImmediate, json_encode([]));
            echo json_encode(['status' => 'cleared']);
            exit;
        }
    }
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $data = file_exists($logFileImmediate) ? json_decode(file_get_contents($logFileImmediate), true) : [];
    echo json_encode($data);
    exit;
}
?>
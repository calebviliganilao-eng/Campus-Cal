<?php

return [
    // Explicit production exclusions; records remain available to their owners and administrators.
    'test_event_titles' => array_filter(array_map('trim', explode('|', env('CAMPUSCAL_TEST_EVENT_TITLES', 'QA TEST 2026-12-06 — workflow check')))),
];

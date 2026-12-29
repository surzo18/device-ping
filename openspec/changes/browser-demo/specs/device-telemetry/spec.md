## ADDED Requirements
### Requirement: Static preview
The demo build SHALL keep every reading in memory and use synthetic sensors.
#### Scenario: Submit a reading
- **WHEN** a visitor selects a sensor and submits a valid percentage
- **THEN** the form displays the saved reading without a network request
- **AND** refreshing clears the readings

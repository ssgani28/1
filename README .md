# ACE Protocol Parser Tool

## Overview
The ACE Protocol Parser is a specialized tool designed to analyze and parse network protocol data, specifically focusing on Network, NX, and Common headers. It processes hex stream data and generates detailed Excel reports with formatted output.

**Version**: 5.8  
**Last Updated**: 2025-05-30 11:17:20  
**Author**: ssganesh282

## Features
- Parses hex stream data from files or direct input
- Generates Excel reports with three separate sheets:
  - Field Descriptions
  - Actual Bytes
  - Converted Values
- Color-coded header sections for better visualization
- Supports both batch file processing and single hex stream analysis

## Installation

### Prerequisites
- Python 3.8 or higher
- Required Python packages:
```bash
pip install openpyxl
```

### Directory Structure
```
project_directory/
│
├── constants.py          # Constants and configurations
├── models.py            # Data classes
├── parser.py            # Packet parsing logic
├── excel_writer.py      # Excel file handling
├── protocol_parser.py   # Main protocol parser class
├── main.py             # Entry point script
│
└── HEX Files/          # Directory for input files
```

## Usage

### 1. File Processing Mode
1. Create a directory named "HEX Files" in the script directory
2. Place your hex stream files (with .txt extension) in the "HEX Files" directory
3. Run the script:
```bash
python main.py
```

### 2. Direct Input Mode
Process a single hex stream directly:
```bash
python main.py "00 01 02 03..."
```

## Output Format

### Excel Workbook Structure

1. **Field Descriptions Sheet**
   - Starts from column D
   - Contains field metadata and descriptions
   - Documents the structure of headers

2. **Actual Bytes Sheet**
   - Color-coded merged headers:
     - Network Header (Light Blue)
     - NX Header (Light Orange)
     - Common Header (Light Green)
   - Raw hexadecimal values

3. **Converted Values Sheet**
   - Same header structure as Actual Bytes
   - Interpreted/converted values

### Header Fields

#### Network Header
- File Name
- Packet ID
- Source Port
- Destination Port

#### NX Header
- H_TYPE
- ML (Message Length)
- SA (Sender Address)
- DA (Destination Address)
- V_SEQ
- SEQ
- M_CTL
- INQ_ID
- TCD
- VER
- GTID
- MODE
- PVER
- PRI
- CBN
- TBN
- BSIZE
- FUI
- Reserved

#### Common Header
- TCD_HIGH
- TCD_LOW
- SRC_DEV
- SYNC_M
- CYC_ID_H
- CYC_ID_L
- VAL_FLAG
- SPARE

## Error Handling
- Validates hex stream format
- Checks for minimum required length
- Provides detailed error messages
- Creates missing directories automatically

## Best Practices
1. Ensure hex stream files are properly formatted
2. Use .txt extension for input files
3. Keep file names simple and descriptive
4. Verify output Excel file after processing

## Troubleshooting

### Common Issues
1. **"No .txt files found" error**
   - Verify files are in the "HEX Files" directory
   - Confirm files have .txt extension

2. **"Invalid hex characters" error**
   - Check hex stream format
   - Remove any invalid characters

3. **"Payload too short" error**
   - Verify hex stream contains complete header data
   - Check minimum length requirements

## Support
For issues and support, please contact:
- Email: support@example.com
- Version: 5.8
- Last Updated: 2025-05-30 11:17:20

## License
Proprietary software. All rights reserved.

---
*Documentation maintained by ssganesh282*  
*Last updated: 2025-05-30 11:17:20*
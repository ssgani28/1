# constants.py
from datetime import datetime

# Current timestamp and user
CURRENT_TIME = "2025-05-30 12:20:15"
CURRENT_USER = "ssganesh282"

# Headers for Excel sheets
HEADERS = [
    "File Name", "Packet ID", "Source Port", "Destination Port",
    # NX Header fields
    "H_TYPE", "ML", "SA", "DA", "V_SEQ", "SEQ", "M_CTL", "INQ_ID", "TCD", 
    "VER", "GTID", "MODE", "PVER", "PRI", "CBN", "TBN", "BSIZE", "FUI", "Reserved",
    # Common Header fields
    "TCD_HIGH", "TCD_LOW", "SRC_DEV", "SYNC_M", "CYC_ID_H", "CYC_ID_L", "VAL_FLAG", "SPARE",
    # Payload field
    "Payload"
]

# Field descriptions metadata
METADATA = [
    ("Offset(Dec)", [
        "0", "4", "8", "12", "16", "20", "24", "28", "40", "42", "43", "51", "52", 
        "53", "54", "55", "56", "58", "62", "0", "1", "2", "3", "4", "5", "6", "7", "80"
    ]),
    ("Field Name", [
        "H_TYPE", "ML", "SA", "DA", "V_SEQ", "SEQ", "M_CTL", "INQ_ID", "TCD", "VER",
        "GTID", "MODE", "PVER", "PRI", "CBN", "TBN", "BSIZE", "FUI", "Reserved",
        "TCD_HIGH", "TCD_LOW", "SRC_DEV", "SYNC_M", "CYC_ID_H", "CYC_ID_L", "VAL_FLAG", "SPARE", "Payload"
    ]),
    ("Size(Bytes)", [
        "4", "4", "4", "4", "4", "4", "4", "12", "2", "1", "8", "1", "1", "1", "1",
        "1", "2", "4", "2", "1", "1", "1", "1", "1", "1", "1", "9", "Variable"
    ]),
    ("Description", [
        "Header type (ASCII)", "Message Length", "Sender Address", "Destination Address",
        "Version", "Serial Num", "Msg Control", "Inquiry ID", "Trans Code", "Prog Ver",
        "Trans ID", "Msg Mode", "Proto Ver", "Priority", "Curr Block", "Total Block",
        "Block Size", "Future Use", "Reserved", "Trans Code H", "Trans Code L",
        "Source Dev", "Sync Master", "Cycle ID H", "Cycle ID L", "Valid Flag", "Reserved", "Raw Payload Data"
    ])
]

# Color definitions for headers
HEADER_COLORS = {
    'network': 'CCEEFF',  # Light blue
    'nx': 'FFE6CC',      # Light orange
    'common': 'E6FFCC',  # Light green
    'payload': 'E6E6E6'  # Light gray
}

# Port to packet type mapping
PORT_MAPPINGS = {
    51001: {"info_number": 0x0001, "type": "Indication-Info_CIU", "group": 1},
    51003: {"info_number": 0x0003, "type": "Indication-Info_CIU", "group": 3},
    51005: {"info_number": 0x0005, "type": "Indication-Info_CIU", "group": 5},
    51007: {"info_number": 0x0007, "type": "Indication-Info_CIU", "group": 7},
    51009: {"info_number": 0x0009, "type": "Indication-Info_CIU", "group": 9},
    51011: {"info_number": 0x0011, "type": "Indication-Info_CIU", "group": 11},
    51013: {"info_number": 0x0013, "type": "Indication-Info_CIU", "group": 13}
}
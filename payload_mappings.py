# payload_mappings.py
from dataclasses import dataclass
from typing import Dict, List

@dataclass
class SegmentDefinition:
    name: str
    byte_size: int
    bit_size: int
    start_offset: int
    end_offset: int

@dataclass
class PacketInfo:
    info_number: int
    type: str
    group: int
    sender: str = "CIU-1"

# Port to Data Type Mapping
PORT_MAPPINGS = {
    51001: PacketInfo(0x0001, "Indication-Info_CIU", 1),
    51003: PacketInfo(0x0003, "Indication-Info_CIU", 3),
    51005: PacketInfo(0x0005, "Indication-Info_CIU", 5),
    51007: PacketInfo(0x0007, "Indication-Info_CIU", 7),
    51009: PacketInfo(0x0009, "Indication-Info_CIU", 9),
    51011: PacketInfo(0x0011, "Indication-Info_CIU", 11),
    51013: PacketInfo(0x0013, "Indication-Info_CIU", 13)
}

# Segment definitions for Ether1
ETHER1_SEGMENTS = [
    SegmentDefinition("CIU_RelayIn", 224, 1792, 240, 464),
    SegmentDefinition("OC1_RelayIn", 224, 1792, 464, 688),
    SegmentDefinition("OC2_RelayIn", 224, 1792, 688, 912),
    SegmentDefinition("CIU_RelayOut", 224, 1792, 912, 1136),
    SegmentDefinition("OC1_RelayOut", 224, 1792, 1136, 1360),
    SegmentDefinition("OC2_RelayOut", 224, 1792, 1360, 1584)
]
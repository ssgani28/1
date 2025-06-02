# models.py
from dataclasses import dataclass
from typing import Dict, List, Optional

@dataclass
class NetworkHeader:
    """Network header structure"""
    src_port: int
    dst_port: int
    current_time: str = "2025-05-30 12:23:57"
    current_user: str = "ssganesh282"

@dataclass
class NXHeader:
    """NX header structure"""
    h_type: str
    msg_length: int
    sender_addr: Dict[str, int]
    dest_addr: Dict[str, int]
    v_seq: int
    seq: int
    m_ctl: int
    inq_id: bytes
    tcd: int
    ver: int
    gtid: bytes
    mode: int
    pver: int
    pri: int
    cbn: int
    tbn: int
    bsize: int
    fui: bytes
    reserved: bytes

@dataclass
class CommonHeader:
    """Common header structure"""
    tcd_high: int
    tcd_low: int
    source_device: int
    sync_master: int
    cycle_id_high: int
    cycle_id_low: int
    valid_flag: int
    spare: bytes

@dataclass
class PayloadSegment:
    """Payload segment structure"""
    name: str
    byte_size: int
    bit_size: int
    start_offset: int
    end_offset: int
    raw_data: bytes
    segment_type: Optional[str] = None

@dataclass
class PayloadAnalysis:
    """Payload analysis structure"""
    packet_id: int
    dest_port: int
    user_data_type: str
    frame_number: str
    sender: str
    info_number: str
    group: int
    segments: List[PayloadSegment]

@dataclass
class ProcessedResult:
    """Structure for processed packet data"""
    actual_bytes: List[str]
    converted_values: List[str]
    payload_analysis: Optional[PayloadAnalysis]
    metadata: Dict[str, str]
    packet_id: int
    filename: str

@dataclass
class AnalysisMetadata:
    """Metadata for analysis"""
    timestamp: str = "2025-05-30 12:23:57"
    user: str = "ssganesh282"
    version: str = "1.0.0"
    description: str = "ACE Protocol Analysis Tool"

@dataclass
class EthernetType:
    """Ethernet type structure"""
    name: str
    byte_size: int
    bit_size: int
    outputs: List[Dict[str, int]]

ETHERNET_TYPES = {
    "Ether1": EthernetType(
        name="Ether1",
        byte_size=224,
        bit_size=1792,
        outputs=[
            {"name": "CIU_RelayIn", "byte_size": 224, "bit_size": 1792},
            {"name": "OC1_RelayIn", "byte_size": 224, "bit_size": 1792},
            {"name": "OC2_RelayIn", "byte_size": 224, "bit_size": 1792},
            {"name": "CIU_RelayOut", "byte_size": 224, "bit_size": 1792},
            {"name": "OC1_RelayOut", "byte_size": 224, "bit_size": 1792},
            {"name": "OC2_RelayOut", "byte_size": 224, "bit_size": 1792}
        ]
    ),
    "Ether2": EthernetType(
        name="Ether2",
        byte_size=224,
        bit_size=1792,
        outputs=[
            {"name": "OC3_RelayIn", "byte_size": 224, "bit_size": 1792},
            {"name": "OC4_RelayIn", "byte_size": 224, "bit_size": 1792},
            {"name": "OC5_RelayIn", "byte_size": 224, "bit_size": 1792},
            {"name": "OC3_RelayOut", "byte_size": 224, "bit_size": 1792},
            {"name": "OC4_RelayOut", "byte_size": 224, "bit_size": 1792},
            {"name": "OC5_RelayOut", "byte_size": 224, "bit_size": 1792}
        ]
    ),
    "Ether3": EthernetType(
        name="Ether3",
        byte_size=224,
        bit_size=1792,
        outputs=[
            {"name": "OC6_RelayIn", "byte_size": 224, "bit_size": 1792},
            {"name": "OC7_RelayIn", "byte_size": 224, "bit_size": 1792},
            {"name": "OC8_RelayIn", "byte_size": 224, "bit_size": 1792},
            {"name": "OC6_RelayOut", "byte_size": 224, "bit_size": 1792},
            {"name": "OC7_RelayOut", "byte_size": 224, "bit_size": 1792},
            {"name": "OC8_RelayOut", "byte_size": 224, "bit_size": 1792}
        ]
    ),
    "Ether4": EthernetType(
        name="Ether4",
        byte_size=1390,
        bit_size=11120,
        outputs=[
            {"name": "Elimfomation", "byte_size": 1390, "bit_size": 11120}
        ]
    ),
    "Ether5": EthernetType(
        name="Ether5",
        byte_size=1024,
        bit_size=8192,
        outputs=[
            {"name": "WorkingStatus", "byte_size": 1024, "bit_size": 8192}
        ]
    ),
    "Ether6": EthernetType(
        name="Ether6",
        byte_size=224,
        bit_size=1792,
        outputs=[
            {"name": "VDU1_ControlInformation", "byte_size": 224, "bit_size": 1792},
            {"name": "VDU2_ControlInformation", "byte_size": 224, "bit_size": 1792},
            {"name": "VDU1_Answer", "byte_size": 224, "bit_size": 1792},
            {"name": "VDU2_Answer", "byte_size": 224, "bit_size": 1792}
        ]
    ),
    "Ether7": EthernetType(
        name="Ether7",
        byte_size=648,
        bit_size=5184,
        outputs=[
            {"name": "El_Status_Cumulative", "byte_size": 648, "bit_size": 5184}
        ]
    )
}
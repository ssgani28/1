# payload_analyzer.py
from typing import Dict, List, Optional
from models import PayloadSegment, PayloadAnalysis, ETHERNET_TYPES
from constants import PORT_MAPPINGS

class PayloadAnalyzer:
    def __init__(self):
        self.current_time = "2025-05-30 12:27:27"
        self.current_user = "ssganesh282"
        
        # Fixed segment definitions for typical packet
        self.SEGMENT_DEFINITIONS = {
            "CIU_RelayIn": {"start": 240, "end": 464, "byte_size": 224, "bit_size": 1792},
            "OC1_RelayIn": {"start": 464, "end": 688, "byte_size": 224, "bit_size": 1792},
            "OC2_RelayIn": {"start": 688, "end": 912, "byte_size": 224, "bit_size": 1792},
            "CIU_RelayOut": {"start": 912, "end": 1136, "byte_size": 224, "bit_size": 1792},
            "OC1_RelayOut": {"start": 1136, "end": 1360, "byte_size": 224, "bit_size": 1792},
            "OC2_RelayOut": {"start": 1360, "end": 1584, "byte_size": 224, "bit_size": 1792}
        }
        
        # CRC configuration
        self.CRC_SIZE = 2
        self.CRC_POLYNOMIAL = 0x18005  # x¹⁶ + x¹² + x³ + 1

    def analyze_payload(self, packet_id: int, dest_port: int, payload: bytes) -> Optional[Dict]:
        """Analyze payload based on destination port"""
        try:
            # Get packet info from port mappings
            packet_info = PORT_MAPPINGS.get(dest_port)
            if not packet_info:
                print(f"Warning: Unknown destination port {dest_port}")
                return None

            # Prepare header information
            header_info = {
                "packet_id": packet_id,
                "dest_port": dest_port,
                "user_data_type": packet_info["type"],
                "frame_number": f"packet{packet_id}",
                "sender": "CIU-1",
                "info_number": f"0x{packet_info['info_number']:04X}",
                "group": packet_info["group"],
                "port_number": dest_port
            }

            # Parse segments
            segments = self._parse_segments(payload)

            return {
                "header_info": header_info,
                "segments": segments
            }

        except Exception as e:
            print(f"Error analyzing payload: {str(e)}")
            return None

    def _parse_segments(self, payload: bytes) -> List[Dict]:
        """Parse payload into segments"""
        segments = []
        
        try:
            # Process each defined segment
            for segment_name, segment_info in self.SEGMENT_DEFINITIONS.items():
                start = segment_info["start"]
                end = segment_info["end"]
                
                # Check if payload has enough data for this segment
                if len(payload) >= end:
                    segment_data = payload[start:end]
                    
                    # Create segment dictionary
                    segment = {
                        "name": segment_name,
                        "byte_size": segment_info["byte_size"],
                        "bit_size": segment_info["bit_size"],
                        "start_offset": start,
                        "end_offset": end,
                        "raw_data": segment_data.hex().upper(),
                        "parsed_values": self._parse_segment_values(segment_name, segment_data)
                    }
                    
                    segments.append(segment)
                else:
                    print(f"Warning: Payload too short for segment {segment_name}")

            # Add CRC if present
            if len(payload) >= len(payload) - self.CRC_SIZE:
                crc_data = payload[-self.CRC_SIZE:]
                segments.append({
                    "name": "CRC",
                    "byte_size": self.CRC_SIZE,
                    "bit_size": self.CRC_SIZE * 8,
                    "start_offset": len(payload) - self.CRC_SIZE,
                    "end_offset": len(payload),
                    "raw_data": crc_data.hex().upper(),
                    "parsed_values": [{"bit_position": "0-15", 
                                     "value": crc_data.hex().upper(),
                                     "description": "CRC-16 Checksum"}]
                })

            return segments

        except Exception as e:
            print(f"Error parsing segments: {str(e)}")
            return []

    def _parse_segment_values(self, segment_name: str, data: bytes) -> List[Dict]:
        """Parse individual values within a segment"""
        values = []
        try:
            # Get Ethernet type information if available
            ether_type = None
            for et in ETHERNET_TYPES.values():
                if any(out["name"] == segment_name for out in et.outputs):
                    ether_type = et
                    break

            # Parse based on segment type
            if segment_name.endswith('_RelayIn'):
                # Parse relay input data
                for i in range(0, len(data), 8):
                    chunk = data[i:i+8]
                    if chunk:
                        values.append({
                            "bit_position": f"{i*8}-{(i+8)*8-1}",
                            "value": chunk.hex().upper(),
                            "description": f"Relay Input Status Block {i//8}"
                        })

            elif segment_name.endswith('_RelayOut'):
                # Parse relay output data
                for i in range(0, len(data), 8):
                    chunk = data[i:i+8]
                    if chunk:
                        values.append({
                            "bit_position": f"{i*8}-{(i+8)*8-1}",
                            "value": chunk.hex().upper(),
                            "description": f"Relay Output Status Block {i//8}"
                        })

            else:
                # Generic parsing for other segments
                for i in range(0, len(data), 16):
                    chunk = data[i:i+16]
                    if chunk:
                        values.append({
                            "bit_position": f"{i*8}-{(i+16)*8-1}",
                            "value": chunk.hex().upper(),
                            "description": f"{segment_name} Data Block {i//16}"
                        })

            return values

        except Exception as e:
            print(f"Error parsing segment values for {segment_name}: {str(e)}")
            return []

    def calculate_crc(self, data: bytes) -> int:
        """Calculate CRC-16 checksum"""
        try:
            crc = 0xFFFF
            for byte in data:
                crc ^= byte << 8
                for _ in range(8):
                    if crc & 0x8000:
                        crc = (crc << 1) ^ self.CRC_POLYNOMIAL
                    else:
                        crc = crc << 1
                crc &= 0xFFFF
            return crc
        except Exception as e:
            print(f"Error calculating CRC: {str(e)}")
            return 0

    def validate_crc(self, data: bytes, expected_crc: int) -> bool:
        """Validate CRC checksum"""
        try:
            calculated_crc = self.calculate_crc(data[:-self.CRC_SIZE])
            return calculated_crc == expected_crc
        except Exception as e:
            print(f"Error validating CRC: {str(e)}")
            return False
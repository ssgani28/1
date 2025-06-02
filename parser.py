# parser.py
import binascii
from models import NetworkHeader, NXHeader, CommonHeader
from constants import PORT_MAPPINGS

class PacketParser:
    def __init__(self):
        self.ethernet_header_size = 14  
        self.ip_header_size = 20        
        self.udp_header_size = 8        
        self.current_time = "2025-05-30 12:25:19"
        self.current_user = "ssganesh282"
        
    def parse_headers(self, hex_stream: str):
        """Parse network headers from hex stream"""
        try:
            hex_stream = hex_stream.replace(" ", "")
            raw_data = binascii.unhexlify(hex_stream)
            
            # Extract source and destination ports from UDP header
            src_port = int.from_bytes(raw_data[34:36], 'big')
            dst_port = int.from_bytes(raw_data[36:38], 'big')
            
            network_header = NetworkHeader(
                src_port=src_port,
                dst_port=dst_port
            )
            
            # Calculate payload start position
            payload_start = self.ethernet_header_size + self.ip_header_size + self.udp_header_size
            payload = raw_data[payload_start:]
            
            return payload, network_header
            
        except binascii.Error as e:
            print(f"Error parsing hex stream: Invalid hex data - {str(e)}")
            raise
        except Exception as e:
            print(f"Error parsing headers: {str(e)}")
            raise

    def parse_nx_header(self, data: bytes) -> NXHeader:
        """Parse NX header from byte data"""
        try:
            if len(data) < 64:
                raise ValueError(f"NX Header requires 64 bytes, got {len(data)}")
                
            return NXHeader(
                h_type=''.join(f'{b:02x}' for b in data[0:4]).upper(),
                msg_length=int.from_bytes(data[4:8], 'big'),
                sender_addr={
                    'DFN': int.from_bytes(data[8:10], 'big'),
                    'LNN': int.from_bytes(data[10:12], 'big')
                },
                dest_addr={
                    'DFN': int.from_bytes(data[12:14], 'big'),
                    'LNN': int.from_bytes(data[14:16], 'big')
                },
                v_seq=int.from_bytes(data[16:20], 'big'),
                seq=int.from_bytes(data[20:24], 'big'),
                m_ctl=int.from_bytes(data[24:28], 'big'),
                inq_id=data[28:40],
                tcd=int.from_bytes(data[40:42], 'big'),
                ver=data[42],
                gtid=data[43:51],
                mode=data[51],
                pver=data[52],
                pri=data[53],
                cbn=data[54],
                tbn=data[55],
                bsize=int.from_bytes(data[56:58], 'big'),
                fui=data[58:62],
                reserved=data[62:64]
            )
        except Exception as e:
            print(f"Error parsing NX header: {str(e)}")
            raise

    def parse_common_header(self, data: bytes) -> CommonHeader:
        """Parse common header from byte data"""
        try:
            if len(data) < 16:
                raise ValueError(f"Common Header requires 16 bytes, got {len(data)}")
                
            return CommonHeader(
                tcd_high=data[0],
                tcd_low=data[1],
                source_device=data[2],
                sync_master=data[3],
                cycle_id_high=data[4],
                cycle_id_low=data[5],
                valid_flag=data[6],
                spare=data[7:16]
            )
        except Exception as e:
            print(f"Error parsing common header: {str(e)}")
            raise

    def format_actual_bytes(self, filename: str, packet_id: int, 
                          network_header: NetworkHeader, 
                          nx_header: NXHeader, 
                          common_header: CommonHeader,
                          payload: bytes) -> list:
        """Format actual bytes for Excel output"""
        try:
            return [
                filename, str(packet_id),
                f"0x{network_header.src_port:04X}",
                f"0x{network_header.dst_port:04X}",
                nx_header.h_type,
                f"0x{nx_header.msg_length:08X}",
                f"{nx_header.sender_addr['DFN']:04X}{nx_header.sender_addr['LNN']:04X}",
                f"{nx_header.dest_addr['DFN']:04X}{nx_header.dest_addr['LNN']:04X}",
                f"0x{nx_header.v_seq:08X}",
                f"0x{nx_header.seq:08X}",
                f"0x{nx_header.m_ctl:08X}",
                nx_header.inq_id.hex().upper(),
                f"0x{nx_header.tcd:04X}",
                f"0x{nx_header.ver:02X}",
                nx_header.gtid.hex().upper(),
                f"0x{nx_header.mode:02X}",
                f"0x{nx_header.pver:02X}",
                f"0x{nx_header.pri:02X}",
                f"0x{nx_header.cbn:02X}",
                f"0x{nx_header.tbn:02X}",
                f"0x{nx_header.bsize:04X}",
                nx_header.fui.hex().upper(),
                nx_header.reserved.hex().upper(),
                f"0x{common_header.tcd_high:02X}",
                f"0x{common_header.tcd_low:02X}",
                f"0x{common_header.source_device:02X}",
                f"0x{common_header.sync_master:02X}",
                f"0x{common_header.cycle_id_high:02X}",
                f"0x{common_header.cycle_id_low:02X}",
                f"0x{common_header.valid_flag:02X}",
                common_header.spare.hex().upper(),
                payload.hex().upper()  # Add payload data in hex format
            ]
        except Exception as e:
            print(f"Error formatting actual bytes: {str(e)}")
            raise

    def format_converted_values(self, filename: str, packet_id: int,
                              network_header: NetworkHeader,
                              nx_header: NXHeader,
                              common_header: CommonHeader,
                              payload: bytes) -> list:
        """Format converted values for Excel output"""
        try:
            # Get port mapping info if available
            port_info = PORT_MAPPINGS.get(network_header.dst_port, {})
            
            return [
                filename, str(packet_id),
                str(network_header.src_port),
                str(network_header.dst_port),
                "NUXM",
                str(nx_header.msg_length),
                f"DFN={nx_header.sender_addr['DFN']},LNN={nx_header.sender_addr['LNN']}",
                f"DFN={nx_header.dest_addr['DFN']},LNN={nx_header.dest_addr['LNN']}",
                str(nx_header.v_seq),
                str(nx_header.seq),
                f"0x{nx_header.m_ctl:08X}",
                "-",  # INQ_ID
                str(nx_header.tcd),
                str(nx_header.ver),
                "-",  # GTID
                "Online" if nx_header.mode == 0 else "Test",
                str(nx_header.pver),
                str(nx_header.pri),
                str(nx_header.cbn),
                str(nx_header.tbn),
                str(nx_header.bsize),
                "-",  # FUI
                "-",  # Reserved
                str(common_header.tcd_high),
                str(common_header.tcd_low),
                str(common_header.source_device),
                str(common_header.sync_master),
                str(common_header.cycle_id_high),
                str(common_header.cycle_id_low),
                str(common_header.valid_flag),
                "-",  # Spare
                self.split_payload_chunks(payload)  # Format payload in chunks
            ]
        except Exception as e:
            print(f"Error formatting converted values: {str(e)}")
            raise

    def validate_hex_stream(self, hex_stream: str) -> bool:
        """Validate hex stream format"""
        try:
            # Remove spaces and check if remaining characters are valid hex
            cleaned = hex_stream.replace(" ", "")
            int(cleaned, 16)  # Will raise ValueError if not valid hex
            
            # Check minimum length (Ethernet + IP + UDP + Headers)
            min_length = 2 * (self.ethernet_header_size + 
                            self.ip_header_size +
                            self.udp_header_size + 80)  # 80 bytes for NX+Common headers
            
            if len(cleaned) < min_length:
                print(f"Hex stream too short: {len(cleaned)} chars, minimum required: {min_length}")
                return False
                
            return True
            
        except ValueError:
            print("Invalid hex characters in stream")
            return False
        except Exception as e:
            print(f"Error validating hex stream: {str(e)}")
            return False

    def split_payload_chunks(self, payload: bytes, chunk_size: int = 32) -> str:
        """Split payload into chunks for better readability"""
        try:
            return ' '.join([payload[i:i+chunk_size].hex().upper() 
                           for i in range(0, len(payload), chunk_size)])
        except Exception as e:
            print(f"Error splitting payload chunks: {str(e)}")
            return payload.hex().upper()
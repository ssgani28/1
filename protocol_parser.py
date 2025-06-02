# protocol_parser.py
import os
from datetime import datetime
from parser import PacketParser
from payload_analyzer import PayloadAnalyzer
from excel_writer import ExcelWriter
from models import ProcessedResult

class ACEProtocolParser:
    def __init__(self):
        self.packet_parser = PacketParser()
        self.payload_analyzer = PayloadAnalyzer()
        self.excel_writer = ExcelWriter()
        self.current_time = "2025-05-30 12:29:03"
        self.current_user = "ssganesh282"

    def process_hex_files(self):
        """Process all hex files in the HEX Files directory"""
        try:
            # Get script directory
            script_dir = os.path.dirname(os.path.abspath(__file__))
            hex_files_dir = os.path.join(script_dir, "HEX Files")
            
            # Validate directory exists
            if not os.path.exists(hex_files_dir):
                print(f"Error: Directory 'HEX Files' not found at {hex_files_dir}")
                return False
                
            # Get all .txt files
            txt_files = [f for f in os.listdir(hex_files_dir) if f.endswith('.txt')]
            
            if not txt_files:
                print("No .txt files found in 'HEX Files' directory.")
                return False
                
            results = []
            
            # Process each file
            for packet_id, filename in enumerate(txt_files, 1):
                file_path = os.path.join(hex_files_dir, filename)
                print(f"\nProcessing file {filename}...")
                
                result = self.process_hex_file(file_path, packet_id)
                
                if result:
                    results.append(result)
                    print(f"Successfully processed {filename}")
                else:
                    print(f"Failed to process file: {filename}")
                    
            # Write results to Excel if any were successful
            if results:
                print("\nWriting results to Excel...")
                success = self.excel_writer.process_results(results)
                if success:
                    print("Excel file created successfully!")
                return success
            
            return False

        except Exception as e:
            print(f"Error in process_hex_files: {str(e)}")
            return False

    def process_hex_file(self, file_path: str, packet_id: int) -> dict:
        """Process a single hex file and return formatted data"""
        try:
            # Read hex file
            with open(file_path, 'r') as f:
                hex_stream = f.read().strip()
            
            # Validate hex stream
            if not self.packet_parser.validate_hex_stream(hex_stream):
                raise ValueError("Invalid hex stream format")
            
            # Parse the hex stream
            payload, network_header = self.packet_parser.parse_headers(hex_stream)
            
            if len(payload) >= 80:  # Minimum length for headers
                # Parse headers
                nx_header = self.packet_parser.parse_nx_header(payload[:64])
                common_header = self.packet_parser.parse_common_header(payload[64:80])
                
                # Get remaining payload after headers
                remaining_payload = payload[80:]
                
                # Get filename from path
                filename = os.path.basename(file_path)
                
                # Format actual bytes and converted values
                actual_bytes = self.packet_parser.format_actual_bytes(
                    filename, packet_id, network_header, nx_header, common_header, remaining_payload
                )
                
                converted_values = self.packet_parser.format_converted_values(
                    filename, packet_id, network_header, nx_header, common_header, remaining_payload
                )
                
                # Analyze payload based on destination port
                payload_analysis = self.payload_analyzer.analyze_payload(
                    packet_id,
                    network_header.dst_port,
                    remaining_payload
                )
                
                # Return structured data
                return {
                    "actual_bytes": actual_bytes,
                    "converted_values": converted_values,
                    "payload_analysis": payload_analysis,
                    "metadata": {
                        "filename": filename,
                        "packet_id": packet_id,
                        "timestamp": self.current_time,
                        "user": self.current_user
                    }
                }
            else:
                raise ValueError(f"Payload too short: {len(payload)} bytes")
                
        except Exception as e:
            print(f"Error processing file {file_path}: {str(e)}")
            return None

    def process_single_hex_stream(self, hex_stream: str) -> dict:
        """Process a single hex stream provided directly"""
        try:
            # Validate and clean hex stream
            hex_stream = self.validate_and_clean_hex_stream(hex_stream)
            
            # Process as packet ID 1
            result = {
                "actual_bytes": None,
                "converted_values": None,
                "payload_analysis": None,
                "metadata": {
                    "filename": "direct_input",
                    "packet_id": 1,
                    "timestamp": self.current_time,
                    "user": self.current_user
                }
            }
            
            # Parse the hex stream
            payload, network_header = self.packet_parser.parse_headers(hex_stream)
            
            if len(payload) >= 80:  # Minimum length for headers
                # Parse headers
                nx_header = self.packet_parser.parse_nx_header(payload[:64])
                common_header = self.packet_parser.parse_common_header(payload[64:80])
                
                # Get remaining payload after headers
                remaining_payload = payload[80:]
                
                # Format actual bytes and converted values
                result["actual_bytes"] = self.packet_parser.format_actual_bytes(
                    "direct_input", 1, network_header, nx_header, common_header, remaining_payload
                )
                
                result["converted_values"] = self.packet_parser.format_converted_values(
                    "direct_input", 1, network_header, nx_header, common_header, remaining_payload
                )
                
                # Analyze payload based on destination port
                result["payload_analysis"] = self.payload_analyzer.analyze_payload(
                    1,
                    network_header.dst_port,
                    remaining_payload
                )
                
                return result
            else:
                raise ValueError(f"Payload too short: {len(payload)} bytes")
                
        except Exception as e:
            print(f"Error processing hex stream: {str(e)}")
            return None

    def validate_and_clean_hex_stream(self, hex_stream: str) -> str:
        """Validate and clean hex stream input"""
        try:
            # Remove whitespace and validate
            cleaned = hex_stream.replace(" ", "").strip()
            
            # Check if string contains only valid hex characters
            if not all(c in '0123456789ABCDEFabcdef' for c in cleaned):
                raise ValueError("Invalid hex characters in stream")
                
            return cleaned
            
        except Exception as e:
            print(f"Error validating hex stream: {str(e)}")
            raise

    def get_processing_status(self) -> dict:
        """Get current processing status and statistics"""
        return {
            "timestamp": self.current_time,
            "user": self.current_user,
            "parser_version": "1.0.0",
            "last_processed": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        }
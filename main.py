# main.py
import os
import sys
from datetime import datetime
from protocol_parser import ACEProtocolParser

def print_banner():
    """Print application banner"""
    banner = """
    ╔══════════════════════════════════════════╗
    ║          ACE Protocol Analyzer           ║
    ║          Version: 1.0.0                  ║
    ║          Date: 2025-05-30               ║
    ╚══════════════════════════════════════════╝
    """
    print(banner)

def print_processing_status(current_file: str, total_files: int, current_count: int):
    """Print processing status"""
    progress = (current_count / total_files) * 100
    print(f"\rProcessing {current_file}... [{progress:3.1f}%]", end="")

def validate_environment():
    """Validate environment setup"""
    required_dirs = ['HEX Files']
    missing_dirs = []

    for dir_name in required_dirs:
        if not os.path.exists(dir_name):
            missing_dirs.append(dir_name)

    if missing_dirs:
        print("\nError: Required directories not found:")
        for dir_name in missing_dirs:
            print(f"- {dir_name}")
        print("\nPlease create the missing directories and add appropriate files.")
        return False

    return True

def main():
    """Main function"""
    try:
        # Print banner
        print_banner()
        
        # Current timestamp and user
        current_time = "2025-05-30 13:30:26"
        current_user = "ssganesh282"
        
        print(f"Current Date and Time (UTC): {current_time}")
        print(f"Current User's Login: {current_user}")
        
        # Validate environment
        if not validate_environment():
            return 1

        # Check for hex files
        hex_files_dir = "HEX Files"
        hex_files = [f for f in os.listdir(hex_files_dir) if f.endswith('.txt')]

        if not hex_files:
            print("\nError: No .txt files found in 'HEX Files' directory.")
            print("Please add hex dump files in .txt format to process.")
            return 1

        print(f"\nFound {len(hex_files)} hex files to process.")
        
        # Initialize parser
        parser = ACEProtocolParser()
        
        # Process files
        print("\nStarting protocol analysis...")
        success = parser.process_hex_files()
        
        if success:
            print("\nProtocol analysis completed successfully!")
            return 0
        else:
            print("\nError: Protocol analysis failed.")
            return 1

    except KeyboardInterrupt:
        print("\n\nOperation cancelled by user.")
        return 1
    except Exception as e:
        print(f"\nError in main: {str(e)}")
        return 1

def run_interactive_mode():
    """Run in interactive mode for single hex stream processing"""
    try:
        print_banner()
        
        parser = ACEProtocolParser()
        
        while True:
            print("\nEnter hex stream (or 'q' to quit):")
            hex_input = input().strip()
            
            if hex_input.lower() == 'q':
                break
                
            if not hex_input:
                print("Please enter a valid hex stream.")
                continue
                
            result = parser.process_single_hex_stream(hex_input)
            
            if result:
                print("\nProcessing successful!")
                # Save to Excel
                parser.excel_writer.process_results([result])
            else:
                print("\nError processing hex stream.")
                
    except KeyboardInterrupt:
        print("\n\nInteractive mode terminated by user.")
    except Exception as e:
        print(f"\nError in interactive mode: {str(e)}")

if __name__ == "__main__":
    # Check command line arguments
    if len(sys.argv) > 1 and sys.argv[1] == '--interactive':
        run_interactive_mode()
    else:
        sys.exit(main())
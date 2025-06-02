# excel_writer.py
from datetime import datetime
from openpyxl import Workbook
from openpyxl.styles import PatternFill, Font, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from constants import HEADERS, METADATA, HEADER_COLORS

class ExcelWriter:
    def __init__(self):
        self.wb = Workbook()
        self.metadata_sheet = self.wb.active
        self.metadata_sheet.title = "Field Descriptions"
        self.actual_bytes_sheet = self.wb.create_sheet("Actual Bytes")
        self.converted_values_sheet = self.wb.create_sheet("Converted Values")
        self.payload_sheet = self.wb.create_sheet("Payload Analysis")
        
        # Current timestamp and user
        self.current_time = "2025-05-30 12:30:39"
        self.current_user = "ssganesh282"
        
        # Define styles
        self.header_font = Font(bold=True, size=12)
        self.title_font = Font(bold=True, size=14)
        self.normal_font = Font(size=11)
        self.centered = Alignment(horizontal='center', vertical='center')
        self.left_aligned = Alignment(horizontal='left', vertical='center')
        self.border = Border(
            left=Side(style='thin'),
            right=Side(style='thin'),
            top=Side(style='thin'),
            bottom=Side(style='thin')
        )

    def write_metadata(self):
        """Write metadata and field descriptions"""
        # Write title
        self.metadata_sheet['A1'] = "ACE Protocol Analysis"
        self.metadata_sheet['A1'].font = self.title_font
        
        # Write timestamp and user info
        self.metadata_sheet['A2'] = f"Current Date and Time (UTC - YYYY-MM-DD HH:MM:SS formatted): {self.current_time}"
        self.metadata_sheet['A3'] = f"Current User's Login: {self.current_user}"
        self.metadata_sheet['A2'].font = self.header_font
        self.metadata_sheet['A3'].font = self.header_font

        # Start metadata from row 5
        current_row = 5
        
        # Write field descriptions
        for idx, (field_type, values) in enumerate(METADATA):
            # Field type in column D
            cell = self.metadata_sheet.cell(row=current_row + idx, column=4)
            cell.value = field_type
            cell.font = self.header_font
            cell.alignment = self.left_aligned
            cell.border = self.border
            
            # Values starting from column E
            for col, value in enumerate(values, 5):
                cell = self.metadata_sheet.cell(row=current_row + idx, column=col)
                cell.value = value
                cell.font = self.normal_font
                cell.alignment = self.centered
                cell.border = self.border

        # Adjust column widths
        for col in range(4, len(values) + 5):
            self.metadata_sheet.column_dimensions[get_column_letter(col)].width = 15

    def setup_data_sheets(self):
        """Setup headers for both data sheets"""
        for sheet in [self.actual_bytes_sheet, self.converted_values_sheet]:
            # Add merged header cells
            # Network Header (columns 1-4)
            sheet.merge_cells('A1:D1')
            network_header = sheet['A1']
            network_header.value = "Network Header"
            network_header.fill = PatternFill(start_color=HEADER_COLORS['network'],
                                            end_color=HEADER_COLORS['network'],
                                            fill_type='solid')
            
            # NX Header (columns 5-23)
            sheet.merge_cells('E1:W1')
            nx_header = sheet['E1']
            nx_header.value = "NX Header"
            nx_header.fill = PatternFill(start_color=HEADER_COLORS['nx'],
                                       end_color=HEADER_COLORS['nx'],
                                       fill_type='solid')
            
            # Common Header (columns 24-31)
            sheet.merge_cells('X1:AE1')
            common_header = sheet['X1']
            common_header.value = "Common Header"
            common_header.fill = PatternFill(start_color=HEADER_COLORS['common'],
                                           end_color=HEADER_COLORS['common'],
                                           fill_type='solid')
            
            # Payload Header (column 32)
            sheet.merge_cells('AF1:AF1')
            payload_header = sheet['AF1']
            payload_header.value = "Payload"
            payload_header.fill = PatternFill(start_color=HEADER_COLORS['payload'],
                                            end_color=HEADER_COLORS['payload'],
                                            fill_type='solid')
            
            # Format merged headers
            for cell in [network_header, nx_header, common_header, payload_header]:
                cell.font = self.header_font
                cell.alignment = self.centered
                cell.border = self.border
            
            # Add subheaders in row 2
            for col, header in enumerate(HEADERS, 1):
                cell = sheet.cell(row=2, column=col)
                cell.value = header
                cell.font = self.header_font
                cell.alignment = self.centered
                cell.border = self.border
                
                # Add matching background color
                if col <= 4:
                    cell.fill = PatternFill(start_color=HEADER_COLORS['network'],
                                          end_color=HEADER_COLORS['network'],
                                          fill_type='solid')
                elif col <= 23:
                    cell.fill = PatternFill(start_color=HEADER_COLORS['nx'],
                                          end_color=HEADER_COLORS['nx'],
                                          fill_type='solid')
                elif col <= 31:
                    cell.fill = PatternFill(start_color=HEADER_COLORS['common'],
                                          end_color=HEADER_COLORS['common'],
                                          fill_type='solid')
                else:
                    cell.fill = PatternFill(start_color=HEADER_COLORS['payload'],
                                          end_color=HEADER_COLORS['payload'],
                                          fill_type='solid')

    def setup_payload_analysis_sheet(self):
        """Setup the payload analysis sheet"""
        # Header section
        header_titles = ["Packet ID", "Dest Port", "User Data Type", "Frame Number", 
                        "Sender", "Info Number", "Group", "Port Number"]
        
        # Write header titles
        for col, title in enumerate(header_titles, 1):
            cell = self.payload_sheet.cell(row=1, column=col)
            cell.value = title
            cell.font = self.header_font
            cell.fill = PatternFill(start_color=HEADER_COLORS['network'],
                                  end_color=HEADER_COLORS['network'],
                                  fill_type='solid')
            cell.alignment = self.centered
            cell.border = self.border

        # Segment section (starts at row 4)
        self.payload_sheet['A4'] = "Segment Details"
        self.payload_sheet['A4'].font = self.title_font
        
        segment_titles = ["Segment Type", "Size (Bytes)", "Size (Bits)", 
                         "Start Offset", "End Offset", "Raw Data"]
        
        # Write segment titles
        for col, title in enumerate(segment_titles, 1):
            cell = self.payload_sheet.cell(row=5, column=col)
            cell.value = title
            cell.font = self.header_font
            cell.fill = PatternFill(start_color=HEADER_COLORS['nx'],
                                  end_color=HEADER_COLORS['nx'],
                                  fill_type='solid')
            cell.alignment = self.centered
            cell.border = self.border

        # Parsed values section (starts at row 15)
        self.payload_sheet['A15'] = "Parsed Values"
        self.payload_sheet['A15'].font = self.title_font
        
        value_titles = ["Segment Type", "Bit Position", "Value", "Description"]
        
        # Write value titles
        for col, title in enumerate(value_titles, 1):
            cell = self.payload_sheet.cell(row=16, column=col)
            cell.value = title
            cell.font = self.header_font
            cell.fill = PatternFill(start_color=HEADER_COLORS['common'],
                                  end_color=HEADER_COLORS['common'],
                                  fill_type='solid')
            cell.alignment = self.centered
            cell.border = self.border

        # Adjust column widths
        for col in range(1, 9):
            self.payload_sheet.column_dimensions[get_column_letter(col)].width = 15

    def write_payload_analysis(self, analysis_data: dict):
        """Write payload analysis data to the sheet"""
        if not analysis_data:
            return

        # Write header information
        header_info = analysis_data["header_info"]
        row = 2  # Start from row 2
        
        for col, value in enumerate(header_info.values(), 1):
            cell = self.payload_sheet.cell(row=row, column=col)
            cell.value = value
            cell.font = self.normal_font
            cell.alignment = self.centered
            cell.border = self.border

        # Write segment information (starting at row 6)
        current_row = 6
        for segment in analysis_data["segments"]:
            segment_data = [
                segment["name"],
                segment["byte_size"],
                segment["bit_size"],
                segment["start_offset"],
                segment["end_offset"],
                segment["raw_data"]
            ]
            
            for col, value in enumerate(segment_data, 1):
                cell = self.payload_sheet.cell(row=current_row, column=col)
                cell.value = value
                cell.font = self.normal_font
                cell.alignment = self.centered
                cell.border = self.border
            
            current_row += 1

        # Write parsed values (starting at row 17)
        current_row = 17
        for segment in analysis_data["segments"]:
            for value in segment["parsed_values"]:
                value_data = [
                    segment["name"],
                    value["bit_position"],
                    value["value"],
                    value["description"]
                ]
                
                for col, val in enumerate(value_data, 1):
                    cell = self.payload_sheet.cell(row=current_row, column=col)
                    cell.value = val
                    cell.font = self.normal_font
                    cell.alignment = self.centered
                    cell.border = self.border
                
                current_row += 1

    def write_data_row(self, sheet, row_num: int, data: list):
        """Write a row of data to specified sheet"""
        for col, value in enumerate(data, 1):
            cell = sheet.cell(row=row_num + 2, column=col)  # +2 for header rows
            cell.value = value
            cell.font = self.normal_font
            cell.alignment = self.centered
            cell.border = self.border

    def write_actual_bytes(self, row_num: int, data: list):
        """Write actual bytes data"""
        self.write_data_row(self.actual_bytes_sheet, row_num, data)

    def write_converted_values(self, row_num: int, data: list):
        """Write converted values data"""
        self.write_data_row(self.converted_values_sheet, row_num, data)

    def process_results(self, results):
        """Process and write all results to Excel"""
        try:
            print("\nInitializing Excel sheets...")
            self.write_metadata()
            self.setup_data_sheets()
            self.setup_payload_analysis_sheet()
            
            print("Processing results...")
            for result in results:
                if isinstance(result, dict):
                    # Write data to main sheets
                    packet_id = result["metadata"]["packet_id"]
                    self.write_actual_bytes(packet_id, result["actual_bytes"])
                    self.write_converted_values(packet_id, result["converted_values"])
                    
                    # Write payload analysis
                    if "payload_analysis" in result and result["payload_analysis"]:
                        self.write_payload_analysis(result["payload_analysis"])
                else:
                    print(f"Warning: Unexpected result format - {type(result)}")
            
            print("Adjusting column widths...")
            self.adjust_column_widths()
            
            print("Saving Excel file...")
            return self.save()
            
        except Exception as e:
            print(f"Error processing results: {str(e)}")
            return False

    def adjust_column_widths(self):
        """Adjust column widths in all sheets"""
        sheets = [self.metadata_sheet, self.actual_bytes_sheet, 
                 self.converted_values_sheet, self.payload_sheet]
        
        for sheet in sheets:
            for col in range(1, sheet.max_column + 1):
                sheet.column_dimensions[get_column_letter(col)].width = 15

    def save(self, filename=None):
        """Save the workbook"""
        if filename is None:
            filename = f"ace_protocol_analysis_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
        
        try:
            self.wb.save(filename)
            print(f"Data successfully exported to {filename}")
            return True
        except Exception as e:
            print(f"Error saving Excel file: {str(e)}")
            return False
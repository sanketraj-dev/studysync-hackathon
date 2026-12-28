"""Generate realistic sample PDFs for StudySync demos and automated testing."""
from __future__ import annotations

from pathlib import Path
import pymupdf as fitz  # PyMuPDF

OUT_DIR = Path(__file__).resolve().parent.parent / "sample_docs"


CHAPTER_SECTIONS = [
    (
        "1. OSI Reference Model",
        [
            "The OSI Model is a seven-layer conceptual framework developed by ISO to standardize how computer systems communicate over a network.",
            "Each layer performs a specific responsibility and communicates only with the layers directly above and below it during encapsulation and decapsulation.",
            "The Physical Layer transmits raw bit streams as electrical, optical, or radio signals across physical media such as copper cables and fiber optics.",
            "The Data Link Layer manages node-to-node frame delivery on the same local network using MAC addresses and detects transmission errors.",
            "The Network Layer handles logical addressing and path selection using routers and IP addresses to move packets across interconnected networks.",
            "The Transport Layer provides end-to-end communication control, segmentation, flow control, and reliability mechanisms through protocols like TCP and UDP.",
            "The Session Layer establishes, coordinates, and terminates communication sessions between two networked applications.",
            "The Presentation Layer translates data formats, handles character encoding, performs compression, and provides encryption or decryption services.",
            "The Application Layer gives end-user software direct access to network services such as web browsing, file transfers, and electronic mail.",
            "Encapsulation adds protocol headers as data moves down the sender stack from layer 7 to layer 1, while decapsulation removes headers at the receiver.",
        ],
    ),
    (
        "2. TCP vs UDP Transport",
        [
            "TCP is a connection-oriented transport protocol that guarantees reliable, ordered delivery of byte streams between network hosts.",
            "Before sending application data, TCP establishes a session through a three-way handshake consisting of SYN, SYN-ACK, and ACK control messages.",
            "TCP uses sequence numbers, acknowledgments, checksums, and retransmission timers to recover lost or corrupted packets accurately.",
            "Flow control in TCP relies on a sliding window mechanism so a fast sender never overwhelms a slower receiver buffer.",
            "UDP is a connectionless transport protocol that sends independent datagrams with minimal header overhead and no delivery guarantee.",
            "Because UDP skips handshakes and retransmissions, it achieves much lower latency than TCP for real-time applications.",
            "Common UDP use cases include live video streaming, online multiplayer gaming, VoIP calls, and quick DNS lookup queries.",
            "Common TCP use cases include web browsing over HTTP or HTTPS, email delivery via SMTP, and reliable file transfer using FTP.",
            "A TCP header uses 20 bytes minimum, whereas a UDP header uses only 8 bytes to keep packet processing lightweight.",
        ],
    ),
    (
        "3. IP Addressing and Subnetting",
        [
            "An IPv4 address is a 32-bit logical identifier written as four decimal octets separated by dots, such as 192.168.1.10.",
            "An IPv6 address is a 128-bit hexadecimal identifier designed to solve IPv4 address exhaustion and simplify packet routing.",
            "A Subnet Mask is a 32-bit value that separates an IPv4 address into its network portion and its host portion.",
            "Subnetting divides a single large IP network into smaller, more manageable subnetworks to reduce broadcast traffic and improve security.",
            "CIDR notation expresses the network prefix length after a slash, for example /24 reserves 24 bits for the network and 8 bits for hosts.",
            "A /24 subnet provides 256 total addresses, of which 254 addresses are usable for host devices after reserving the network and broadcast addresses.",
            "DHCP is a network management protocol that automatically assigns IP addresses, subnet masks, default gateways, and DNS servers to devices.",
            "NAT is a routing technique that translates private internal IP addresses into a shared public IP address so devices can access the internet.",
        ],
    ),
    (
        "4. HTTP, HTTPS and DNS",
        [
            "HTTP is an application-layer request-response protocol used by web browsers to fetch HTML pages, stylesheets, images, and API data.",
            "By default, standard HTTP runs over TCP port 80 and sends messages in plaintext without cryptographic protection.",
            "HTTPS is the secure version of HTTP that encrypts traffic using TLS certificates over TCP port 443 to prevent eavesdropping and tampering.",
            "A TLS handshake authenticates the web server using a digital certificate issued by a trusted Certificate Authority and negotiates session keys.",
            "DNS is a hierarchical naming system that translates human-readable domain names like example.com into machine-routable IP addresses.",
            "DNS caching temporarily stores resolved records on browsers, operating systems, and recursive resolvers to reduce lookup latency.",
            "Common HTTP status codes include 200 OK for successful responses, 404 Not Found for missing resources, and 500 for server errors.",
            "HTTP is described as stateless because each request is processed independently unless cookies or tokens maintain session context.",
        ],
    ),
    (
        "5. Network Security Fundamentals",
        [
            "The CIA Triad is a foundational security model consisting of Confidentiality, Integrity, and Availability for protecting information systems.",
            "Confidentiality ensures sensitive data is accessible only to authorized users through access controls and strong encryption algorithms.",
            "Integrity guarantees that transmitted or stored data has not been altered unexpectedly by attackers or transmission faults.",
            "Availability ensures network services and data remain reliably accessible to legitimate users whenever needed.",
            "A Firewall is a security device or software filter that monitors and blocks unauthorized incoming or outgoing traffic based on configured rules.",
            "Encryption transforms readable plaintext into scrambled ciphertext using mathematical algorithms and secret keys.",
            "A VPN is a virtual private network that creates an encrypted tunnel across public internet infrastructure to protect remote traffic.",
            "A DDoS attack is a distributed denial-of-service assault that floods a server with coordinated traffic from many compromised machines.",
            "Multi-Factor Authentication requires two or more independent verification factors such as a password and a one-time security code.",
        ],
    ),
]


def build_text_chapter_pdf(output_path: Path) -> None:
    doc = fitz.open()
    page_width, page_height = 595, 842  # A4
    margin_x = 52
    y_limit = page_height - 56

    page = doc.new_page(width=page_width, height=page_height)
    y = 62

    # Cover header bar
    header_rect = fitz.Rect(margin_x, 42, page_width - margin_x, 128)
    page.draw_rect(header_rect, color=None, fill=(0.06, 0.12, 0.21))
    page.insert_text((margin_x + 20, 78), "Computer Networks Fundamentals", fontsize=22, fontname="helv", color=(1, 1, 1))
    page.insert_text(
        (margin_x + 20, 104),
        "StudySync Demo Chapter  •  BCA Semester 2 Revision Notes",
        fontsize=11,
        fontname="helv",
        color=(0.75, 0.85, 0.98),
    )
    y = 156

    # Intro paragraph
    intro_rect = fitz.Rect(margin_x, y, page_width - margin_x, y + 48)
    page.insert_textbox(
        intro_rect,
        "This study chapter summarises core networking concepts required for undergraduate exams, "
        "covering the OSI architecture, transport protocols, IP addressing, web protocols, and foundational security.",
        fontsize=10.5,
        fontname="helv",
        color=(0.22, 0.28, 0.36),
        lineheight=1.4,
    )
    y += 58

    def new_page_if_needed(needed_height: float) -> None:
        nonlocal page, y
        if y + needed_height > y_limit:
            page = doc.new_page(width=page_width, height=page_height)
            y = 58

    for heading, paragraphs in CHAPTER_SECTIONS:
        new_page_if_needed(80)
        # Heading bar
        page.draw_line((margin_x, y + 20), (page_width - margin_x, y + 20), color=(0.15, 0.39, 0.92), width=1.4)
        page.insert_text((margin_x, y + 14), heading, fontsize=15, fontname="helv", color=(0.06, 0.12, 0.21))
        y += 32

        for para in paragraphs:
            est_lines = max(2, (len(para) // 82) + 1)
            box_height = est_lines * 16 + 8
            new_page_if_needed(box_height)
            rect = fitz.Rect(margin_x, y, page_width - margin_x, y + box_height)
            page.insert_textbox(
                rect,
                para,
                fontsize=10.5,
                fontname="helv",
                color=(0.1, 0.13, 0.18),
                lineheight=1.38,
            )
            y += box_height + 2
        y += 10

    # Add page footers
    total_pages = doc.page_count
    for idx, p in enumerate(doc, start=1):
        p.insert_text(
            (margin_x, page_height - 28),
            f"StudySync Sample Study Material — Computer Networks  |  Page {idx} of {total_pages}",
            fontsize=8.5,
            fontname="helv",
            color=(0.45, 0.5, 0.58),
        )

    doc.set_metadata(
        {
            "title": "Computer Networks Fundamentals",
            "author": "StudySync Demo Generator",
            "subject": "OSI Model, TCP/UDP, IP Addressing, HTTP/DNS, Network Security",
        }
    )
    doc.save(str(output_path))
    doc.close()


def build_scanned_image_pdf(output_path: Path) -> None:
    """Create a genuine image-only PDF with zero selectable text to test SCANNED_PDF detection."""
    # First render a temporary text page to a raster PNG image
    temp_doc = fitz.open()
    temp_page = temp_doc.new_page(width=595, height=842)
    temp_page.insert_text((72, 120), "HANDWRITTEN / SCANNED LECTURE NOTES", fontsize=18, fontname="helv", color=(0.15, 0.15, 0.15))
    temp_page.insert_text((72, 165), "This page was rasterized as a flat image.", fontsize=12, fontname="helv", color=(0.3, 0.3, 0.3))
    temp_page.insert_text((72, 195), "It contains NO selectable text layer for PyMuPDF.", fontsize=12, fontname="helv", color=(0.3, 0.3, 0.3))
    pix = temp_page.get_pixmap(dpi=110)
    img_bytes = pix.tobytes("jpeg", jpg_quality=65)
    temp_doc.close()

    # Now embed only the raster image into the real PDF
    scanned_doc = fitz.open()
    page = scanned_doc.new_page(width=595, height=842)
    page.insert_image(fitz.Rect(0, 0, 595, 842), stream=img_bytes)
    scanned_doc.save(str(output_path))
    scanned_doc.close()


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    chapter_path = OUT_DIR / "computer_networks_chapter.pdf"
    scanned_path = OUT_DIR / "scanned_sample_demo.pdf"
    build_text_chapter_pdf(chapter_path)
    build_scanned_image_pdf(scanned_path)
    print(f"Generated: {chapter_path} ({chapter_path.stat().st_size:,} bytes)")
    print(f"Generated: {scanned_path} ({scanned_path.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()

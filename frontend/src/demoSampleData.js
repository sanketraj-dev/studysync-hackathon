// Auto-generated from sample_docs/computer_networks_chapter.pdf via PyMuPDF.
// Used ONLY when StudySync is hosted statically (e.g. GitHub Pages) with no backend API.

export const DEMO_SAMPLE_DOC = {
  "filename": "computer_networks_chapter.pdf",
  "title": "Computer Networks Fundamentals",
  "file_size": 18992,
  "page_count": 4,
  "word_count": 946,
  "char_count": 6507,
  "is_sample": true,
  "extracted_preview": "Computer Networks Fundamentals StudySync Demo Chapter \u00b7 BCA Semester 2 Revision Notes This study chapter summarises core networking concepts required for undergraduate exams, covering the OSI architecture, transport protocols, IP addressing, web protocols, and foundational security. 1. OSI Reference Model The OSI Model is a seven-layer conceptual framework developed by ISO to standardize how computer systems communicate over a network. Each layer performs a specific responsibility and communicates only with the layers directly above and below it during encapsulation and decapsulation. The Physical Layer transmits raw bit streams as electrical, optical, or radio signals across physical media such as copper cables and fiber optics. The Data Link Layer manages node-to-node frame delivery on the same local network using MAC addresses and detects transmission errors. The Network Layer handles logical addressing and path selection using routers and IP addresses to move packets across interconnected networks. The Transport Layer provides end-to-end communication control, segmentation, flow control, and reliability mechanisms through protocols like TCP and UDP. The Session Layer establishes, coordinates, and terminates communication sessions between two networked applications. The Presentation Layer translates data formats, handles character encoding, performs compression, and provides encryption or decryption services. The Application Layer gives end-user software direct access to network services such as web browsing, file transfers, and electronic mail. Encapsulation adds protocol headers as data moves down the sender stack from layer 7 to layer 1, while decapsulation removes headers at the receiver. 2. TCP vs UDP Transport TCP is a connection-oriented transport protocol that guarantees reliable, ordered delivery of byte streams between network hosts. StudySync Sample Study Material \u00b7 Computer Networks | Page 1 of 4\n\nBefore sending application data, TCP establishes a session through a three-way handshake consisting of SYN, SYN-ACK, and ACK control messages. TCP uses sequence numbers, acknowledgments, checksums, and retransmission timers to recover lost or corrupted packets accurately. Flow control in TCP relies on a sliding window mechanism so a fast sender never overwhelms a slower receiver buffer. UDP is a connectionless transport protocol that sends\n\n... [preview truncated \u2014 full extracted text is used for summaries and quizzes]",
  "headings": [
    "Computer Networks Fundamentals",
    "OSI Reference Model",
    "TCP vs UDP Transport",
    "IP Addressing and Subnetting",
    "HTTP, HTTPS and DNS",
    "Network Security Fundamentals"
  ],
  "warnings": [],
  "topics_detected": [
    "OSI Reference Model",
    "TCP vs UDP Transport",
    "IP Addressing and Subnetting",
    "HTTP, HTTPS and DNS",
    "Network Security Fundamentals"
  ]
};

export const DEMO_SUMMARY_DATA = {
  "title": "Computer Networks Fundamentals",
  "executive_summary": "TCP is a connection-oriented transport protocol that guarantees reliable, ordered delivery of byte streams between network hosts. DHCP is a network management protocol that automatically assigns IP addresses, subnet masks, default gateways, and DNS servers to devices. NAT is a routing technique that translates private internal IP addresses into a shared public IP address so devices can access the internet.",
  "sections": [
    {
      "heading": "OSI Reference Model",
      "overview": "The OSI Model is a seven-layer conceptual framework developed by ISO to standardize how computer systems communicate over a network.",
      "key_points": [
        "The Physical Layer transmits raw bit streams as electrical, optical, or radio signals across physical media such as copper cables and fiber optics.",
        "The Network Layer handles logical addressing and path selection using routers and IP addresses to move packets across interconnected networks.",
        "The Presentation Layer translates data formats, handles character encoding, performs compression, and provides encryption or decryption services.",
        "Encapsulation adds protocol headers as data moves down the sender stack from layer 7 to layer 1, while decapsulation removes headers at the receiver."
      ],
      "source_excerpt": "Each layer performs a specific responsibility and communicates only with the layers directly above and below it during encapsulation and decapsulation."
    },
    {
      "heading": "TCP vs UDP Transport",
      "overview": "TCP is a connection-oriented transport protocol that guarantees reliable, ordered delivery of byte streams between network hosts.",
      "key_points": [
        "UDP is a connectionless transport protocol that sends independent datagrams with minimal header overhead and no delivery guarantee.",
        "Common UDP use cases include live video streaming, online multiplayer gaming, VoIP calls, and quick DNS lookup queries.",
        "Common TCP use cases include web browsing over HTTP or HTTPS, email delivery via SMTP, and reliable file transfer using FTP.",
        "A TCP header uses 20 bytes minimum, whereas a UDP header uses only 8 bytes to keep packet processing lightweight."
      ],
      "source_excerpt": "Before sending application data, TCP establishes a session through a three-way handshake consisting of SYN, SYN-ACK, and ACK control messages."
    },
    {
      "heading": "IP Addressing and Subnetting",
      "overview": "An IPv4 address is a 32-bit logical identifier written as four decimal octets separated by dots, such as 192.168.1.10.",
      "key_points": [
        "An IPv6 address is a 128-bit hexadecimal identifier designed to solve IPv4 address exhaustion and simplify packet routing.",
        "A Subnet Mask is a 32-bit value that separates an IPv4 address into its network portion and its host portion.",
        "Subnetting divides a single large IP network into smaller, more manageable subnetworks to reduce broadcast traffic and improve security.",
        "DHCP is a network management protocol that automatically assigns IP addresses, subnet masks, default gateways, and DNS servers to devices."
      ],
      "source_excerpt": "CIDR notation expresses the network prefix length after a slash, for example /24 reserves 24 bits for the network and 8 bits for hosts."
    },
    {
      "heading": "HTTP, HTTPS and DNS",
      "overview": "HTTP is an application-layer request-response protocol used by web browsers to fetch HTML pages, stylesheets, images, and API data.",
      "key_points": [
        "HTTPS is the secure version of HTTP that encrypts traffic using TLS certificates over TCP port 443 to prevent eavesdropping and tampering.",
        "DNS is a hierarchical naming system that translates human-readable domain names like example.com into machine-routable IP addresses.",
        "DNS caching temporarily stores resolved records on browsers, operating systems, and recursive resolvers to reduce lookup latency.",
        "Common HTTP status codes include 200 OK for successful responses, 404 Not Found for missing resources, and 500 for server errors."
      ],
      "source_excerpt": "By default, standard HTTP runs over TCP port 80 and sends messages in plaintext without cryptographic protection."
    },
    {
      "heading": "Network Security Fundamentals",
      "overview": "The CIA Triad is a foundational security model consisting of Confidentiality, Integrity, and Availability for protecting information systems.",
      "key_points": [
        "Confidentiality ensures sensitive data is accessible only to authorized users through access controls and strong encryption algorithms.",
        "Availability ensures network services and data remain reliably accessible to legitimate users whenever needed.",
        "A Firewall is a security device or software filter that monitors and blocks unauthorized incoming or outgoing traffic based on configured rules.",
        "A VPN is a virtual private network that creates an encrypted tunnel across public internet infrastructure to protect remote traffic."
      ],
      "source_excerpt": "Integrity guarantees that transmitted or stored data has not been altered unexpectedly by attackers or transmission faults."
    }
  ],
  "key_terms": [
    {
      "term": "OSI Model",
      "definition": "A seven-layer conceptual framework developed by ISO to standardize how computer systems communicate over a network.",
      "topic": "OSI Reference Model"
    },
    {
      "term": "TCP",
      "definition": "A connection-oriented transport protocol that guarantees reliable, ordered delivery of byte streams between network hosts.",
      "topic": "TCP vs UDP Transport"
    },
    {
      "term": "UDP",
      "definition": "A connectionless transport protocol that sends independent datagrams with minimal header overhead and no delivery guarantee.",
      "topic": "TCP vs UDP Transport"
    },
    {
      "term": "IPv4 address",
      "definition": "A 32-bit logical identifier written as four decimal octets separated by dots, such as 192.168.1.10.",
      "topic": "IP Addressing and Subnetting"
    },
    {
      "term": "IPv6 address",
      "definition": "A 128-bit hexadecimal identifier designed to solve IPv4 address exhaustion and simplify packet routing.",
      "topic": "IP Addressing and Subnetting"
    },
    {
      "term": "Subnet Mask",
      "definition": "A 32-bit value that separates an IPv4 address into its network portion and its host portion.",
      "topic": "IP Addressing and Subnetting"
    },
    {
      "term": "DHCP",
      "definition": "A network management protocol that automatically assigns IP addresses, subnet masks, default gateways, and DNS servers to devices.",
      "topic": "IP Addressing and Subnetting"
    },
    {
      "term": "NAT",
      "definition": "A routing technique that translates private internal IP addresses into a shared public IP address so devices can access the internet.",
      "topic": "IP Addressing and Subnetting"
    },
    {
      "term": "HTTP",
      "definition": "An application-layer request-response protocol used by web browsers to fetch HTML pages, stylesheets, images, and API data.",
      "topic": "HTTP, HTTPS and DNS"
    },
    {
      "term": "HTTPS",
      "definition": "The secure version of HTTP that encrypts traffic using TLS certificates over TCP port 443 to prevent eavesdropping and tampering.",
      "topic": "HTTP, HTTPS and DNS"
    },
    {
      "term": "DNS",
      "definition": "A hierarchical naming system that translates human-readable domain names like example.com into machine-routable IP addresses.",
      "topic": "HTTP, HTTPS and DNS"
    },
    {
      "term": "CIA Triad",
      "definition": "A foundational security model consisting of Confidentiality, Integrity, and Availability for protecting information systems.",
      "topic": "Network Security Fundamentals"
    }
  ],
  "topics": [
    "OSI Reference Model",
    "TCP vs UDP Transport",
    "IP Addressing and Subnetting",
    "HTTP, HTTPS and DNS",
    "Network Security Fundamentals"
  ]
};

export const DEMO_QUESTION_BANK = [
  {
    "id": "q-a753cb1f",
    "question": "In the context of OSI Reference Model, which concept is described as: \"a seven-layer conceptual framework developed by ISO to standardize how computer systems communicate over a network\"?",
    "options": [
      "Subnet Mask",
      "DDoS attack",
      "TCP",
      "OSI Model"
    ],
    "correct_index": 3,
    "explanation": "Your notes define OSI Model directly as: \"a seven-layer conceptual framework developed by ISO to standardize how computer systems communicate over a network.\"",
    "topic": "OSI Reference Model",
    "difficulty": "easy",
    "source_excerpt": "OSI Model: a seven-layer conceptual framework developed by ISO to standardize how computer systems communicate over a network."
  },
  {
    "id": "q-0072bf30",
    "question": "In the context of TCP vs UDP Transport, which concept is described as: \"a connection-oriented transport protocol that guarantees reliable, ordered delivery of byte streams between network hosts\"?",
    "options": [
      "DNS",
      "Firewall",
      "VPN",
      "TCP"
    ],
    "correct_index": 3,
    "explanation": "Your notes define TCP directly as: \"a connection-oriented transport protocol that guarantees reliable, ordered delivery of byte streams between network hosts.\"",
    "topic": "TCP vs UDP Transport",
    "difficulty": "easy",
    "source_excerpt": "TCP: a connection-oriented transport protocol that guarantees reliable, ordered delivery of byte streams between network hosts."
  },
  {
    "id": "q-d87f037f",
    "question": "In the context of IP Addressing and Subnetting, which concept is described as: \"a 32-bit logical identifier written as four decimal octets separated by dots, such as 192.168.1.10\"?",
    "options": [
      "NAT",
      "HTTP",
      "IPv4 address",
      "DDoS attack"
    ],
    "correct_index": 2,
    "explanation": "Your notes define IPv4 address directly as: \"a 32-bit logical identifier written as four decimal octets separated by dots, such as 192.168.1.10.\"",
    "topic": "IP Addressing and Subnetting",
    "difficulty": "easy",
    "source_excerpt": "IPv4 address: a 32-bit logical identifier written as four decimal octets separated by dots, such as 192.168.1.10."
  },
  {
    "id": "q-a2de140c",
    "question": "In the context of HTTP, HTTPS and DNS, which concept is described as: \"an application-layer request-response protocol used by web browsers to fetch HTML pages, stylesheets, images, and API data\"?",
    "options": [
      "UDP",
      "VPN",
      "IPv4 address",
      "HTTP"
    ],
    "correct_index": 3,
    "explanation": "Your notes define HTTP directly as: \"an application-layer request-response protocol used by web browsers to fetch HTML pages, stylesheets, images, and API data.\"",
    "topic": "HTTP, HTTPS and DNS",
    "difficulty": "easy",
    "source_excerpt": "HTTP: an application-layer request-response protocol used by web browsers to fetch HTML pages, stylesheets, images, and API data."
  },
  {
    "id": "q-63ca6497",
    "question": "In the context of Network Security Fundamentals, which concept is described as: \"a foundational security model consisting of Confidentiality, Integrity, and Availability for protecting information systems\"?",
    "options": [
      "Subnet Mask",
      "IPv6 address",
      "IPv4 address",
      "CIA Triad"
    ],
    "correct_index": 3,
    "explanation": "Your notes define CIA Triad directly as: \"a foundational security model consisting of Confidentiality, Integrity, and Availability for protecting information systems.\"",
    "topic": "Network Security Fundamentals",
    "difficulty": "easy",
    "source_excerpt": "CIA Triad: a foundational security model consisting of Confidentiality, Integrity, and Availability for protecting information systems."
  },
  {
    "id": "q-e566bd8e",
    "question": "Complete this statement from TCP vs UDP Transport: \"A TCP header uses ________ minimum, whereas a UDP header uses only 8 bytes to keep packet processing lightweight.\"",
    "options": [
      "20 bytes",
      "30 bytes",
      "40 bytes",
      "10 bytes"
    ],
    "correct_index": 0,
    "explanation": "The document states: \"A TCP header uses 20 bytes minimum, whereas a UDP header uses only 8 bytes to keep packet processing lightweight.\"",
    "topic": "TCP vs UDP Transport",
    "difficulty": "medium",
    "source_excerpt": "A TCP header uses 20 bytes minimum, whereas a UDP header uses only 8 bytes to keep packet processing lightweight."
  },
  {
    "id": "q-5f226e09",
    "question": "Complete this statement from IP Addressing and Subnetting: \"CIDR notation expresses the network prefix length after a slash, for example /24 reserves ________ for the network and 8 bits for hosts.\"",
    "options": [
      "12 bits",
      "34 bits",
      "48 bits",
      "24 bits"
    ],
    "correct_index": 3,
    "explanation": "The document states: \"CIDR notation expresses the network prefix length after a slash, for example /24 reserves 24 bits for the network and 8 bits for hosts.\"",
    "topic": "IP Addressing and Subnetting",
    "difficulty": "medium",
    "source_excerpt": "CIDR notation expresses the network prefix length after a slash, for example /24 reserves 24 bits for the network and 8 bits for hosts."
  },
  {
    "id": "q-2264fe10",
    "question": "Fill in the blank based on OSI Reference Model: \"The Transport Layer provides end-to-end communication control, segmentation, flow control, and reliability mechanisms through protocols like ________ and UDP.\"",
    "options": [
      "VPN",
      "OSI Model",
      "TCP",
      "HTTPS"
    ],
    "correct_index": 2,
    "explanation": "The missing term is TCP. Source text: \"The Transport Layer provides end-to-end communication control, segmentation, flow control, and reliability mechanisms through protocols like TCP and UDP.\"",
    "topic": "OSI Reference Model",
    "difficulty": "hard",
    "source_excerpt": "The Transport Layer provides end-to-end communication control, segmentation, flow control, and reliability mechanisms through protocols like TCP and UDP."
  },
  {
    "id": "q-5bf24f71",
    "question": "In the context of HTTP, HTTPS and DNS, which concept is described as: \"the secure version of HTTP that encrypts traffic using TLS certificates over TCP port 443 to prevent eavesdropping and tampering\"?",
    "options": [
      "IPv6 address",
      "OSI Model",
      "HTTPS",
      "DHCP"
    ],
    "correct_index": 2,
    "explanation": "Your notes define HTTPS directly as: \"the secure version of HTTP that encrypts traffic using TLS certificates over TCP port 443 to prevent eavesdropping and tampering.\"",
    "topic": "HTTP, HTTPS and DNS",
    "difficulty": "easy",
    "source_excerpt": "HTTPS: the secure version of HTTP that encrypts traffic using TLS certificates over TCP port 443 to prevent eavesdropping and tampering."
  },
  {
    "id": "q-81a3a667",
    "question": "In the context of Network Security Fundamentals, which concept is described as: \"a security device or software filter that monitors and blocks unauthorized incoming or outgoing traffic based on configured rules\"?",
    "options": [
      "IPv4 address",
      "Firewall",
      "CIA Triad",
      "NAT"
    ],
    "correct_index": 1,
    "explanation": "Your notes define Firewall directly as: \"a security device or software filter that monitors and blocks unauthorized incoming or outgoing traffic based on configured rules.\"",
    "topic": "Network Security Fundamentals",
    "difficulty": "easy",
    "source_excerpt": "Firewall: a security device or software filter that monitors and blocks unauthorized incoming or outgoing traffic based on configured rules."
  },
  {
    "id": "q-c7eaddf7",
    "question": "In the context of TCP vs UDP Transport, which concept is described as: \"a connectionless transport protocol that sends independent datagrams with minimal header overhead and no delivery guarantee\"?",
    "options": [
      "CIA Triad",
      "IPv6 address",
      "UDP",
      "IPv4 address"
    ],
    "correct_index": 2,
    "explanation": "Your notes define UDP directly as: \"a connectionless transport protocol that sends independent datagrams with minimal header overhead and no delivery guarantee.\"",
    "topic": "TCP vs UDP Transport",
    "difficulty": "easy",
    "source_excerpt": "UDP: a connectionless transport protocol that sends independent datagrams with minimal header overhead and no delivery guarantee."
  },
  {
    "id": "q-30ff0727",
    "question": "In the context of IP Addressing and Subnetting, which concept is described as: \"a 128-bit hexadecimal identifier designed to solve IPv4 address exhaustion and simplify packet routing\"?",
    "options": [
      "Subnet Mask",
      "Firewall",
      "HTTPS",
      "IPv6 address"
    ],
    "correct_index": 3,
    "explanation": "Your notes define IPv6 address directly as: \"a 128-bit hexadecimal identifier designed to solve IPv4 address exhaustion and simplify packet routing.\"",
    "topic": "IP Addressing and Subnetting",
    "difficulty": "easy",
    "source_excerpt": "IPv6 address: a 128-bit hexadecimal identifier designed to solve IPv4 address exhaustion and simplify packet routing."
  },
  {
    "id": "q-986caa81",
    "question": "Fill in the blank based on HTTP, HTTPS and DNS: \"By default, standard HTTP runs over ________ port 80 and sends messages in plaintext without cryptographic protection.\"",
    "options": [
      "OSI Model",
      "DNS",
      "TCP",
      "UDP"
    ],
    "correct_index": 2,
    "explanation": "The missing term is TCP. Source text: \"By default, standard HTTP runs over TCP port 80 and sends messages in plaintext without cryptographic protection.\"",
    "topic": "HTTP, HTTPS and DNS",
    "difficulty": "hard",
    "source_excerpt": "By default, standard HTTP runs over TCP port 80 and sends messages in plaintext without cryptographic protection."
  },
  {
    "id": "q-99249ec0",
    "question": "Fill in the blank based on TCP vs UDP Transport: \"Before sending application data, ________ establishes a session through a three-way handshake consisting of SYN, SYN-ACK, and ACK control messages.\"",
    "options": [
      "Subnet Mask",
      "CIA Triad",
      "TCP",
      "IPv4 address"
    ],
    "correct_index": 2,
    "explanation": "The missing term is TCP. Source text: \"Before sending application data, TCP establishes a session through a three-way handshake consisting of SYN, SYN-ACK, and ACK control messages.\"",
    "topic": "TCP vs UDP Transport",
    "difficulty": "hard",
    "source_excerpt": "Before sending application data, TCP establishes a session through a three-way handshake consisting of SYN, SYN-ACK, and ACK control messages."
  },
  {
    "id": "q-9b5ff624",
    "question": "Fill in the blank based on TCP vs UDP Transport: \"________ uses sequence numbers, acknowledgments, checksums, and retransmission timers to recover lost or corrupted packets accurately.\"",
    "options": [
      "HTTPS",
      "HTTP",
      "TCP",
      "VPN"
    ],
    "correct_index": 2,
    "explanation": "The missing term is TCP. Source text: \"TCP uses sequence numbers, acknowledgments, checksums, and retransmission timers to recover lost or corrupted packets accurately.\"",
    "topic": "TCP vs UDP Transport",
    "difficulty": "hard",
    "source_excerpt": "TCP uses sequence numbers, acknowledgments, checksums, and retransmission timers to recover lost or corrupted packets accurately."
  },
  {
    "id": "q-ff934898",
    "question": "According to the uploaded notes, which statement best describes DNS?",
    "options": [
      "A virtual private network that creates an encrypted tunnel across public internet infrastructure to protect remote traffic",
      "A foundational security model consisting of Confidentiality, Integrity, and Availability for protecting information systems",
      "A hierarchical naming system that translates human-readable domain names like example.com into machine-routable IP addresses",
      "Described as stateless because each request is processed independently unless cookies or tokens maintain session context"
    ],
    "correct_index": 2,
    "explanation": "In \"HTTP, HTTPS and DNS\", DNS is explained as: a hierarchical naming system that translates human-readable domain names like example.com into machine-routable IP addresses.",
    "topic": "HTTP, HTTPS and DNS",
    "difficulty": "medium",
    "source_excerpt": "DNS \u2014 a hierarchical naming system that translates human-readable domain names like example.com into machine-routable IP addresses."
  },
  {
    "id": "q-7fbc0bb9",
    "question": "According to the uploaded notes, which statement best describes VPN?",
    "options": [
      "A security device or software filter that monitors and blocks unauthorized incoming or outgoing traffic based on configured...",
      "A virtual private network that creates an encrypted tunnel across public internet infrastructure to protect remote traffic",
      "Described as stateless because each request is processed independently unless cookies or tokens maintain session context",
      "A connection-oriented transport protocol that guarantees reliable, ordered delivery of byte streams between network hosts"
    ],
    "correct_index": 1,
    "explanation": "In \"Network Security Fundamentals\", VPN is explained as: a virtual private network that creates an encrypted tunnel across public internet infrastructure to protect remote traffic.",
    "topic": "Network Security Fundamentals",
    "difficulty": "medium",
    "source_excerpt": "VPN \u2014 a virtual private network that creates an encrypted tunnel across public internet infrastructure to protect remote traffic."
  },
  {
    "id": "q-600d6d05",
    "question": "Fill in the blank based on TCP vs UDP Transport: \"Flow control in ________ relies on a sliding window mechanism so a fast sender never overwhelms a slower receiver buffer.\"",
    "options": [
      "VPN",
      "HTTPS",
      "TCP",
      "Subnet Mask"
    ],
    "correct_index": 2,
    "explanation": "The missing term is TCP. Source text: \"Flow control in TCP relies on a sliding window mechanism so a fast sender never overwhelms a slower receiver buffer.\"",
    "topic": "TCP vs UDP Transport",
    "difficulty": "hard",
    "source_excerpt": "Flow control in TCP relies on a sliding window mechanism so a fast sender never overwhelms a slower receiver buffer."
  },
  {
    "id": "q-699d643a",
    "question": "According to the uploaded notes, which statement best describes Subnet Mask?",
    "options": [
      "A 32-bit value that separates an IPv4 address into its network portion and its host portion",
      "A 32-bit logical identifier written as four decimal octets separated by dots, such as 192.168.1.10",
      "Described as stateless because each request is processed independently unless cookies or tokens maintain session context",
      "A 128-bit hexadecimal identifier designed to solve IPv4 address exhaustion and simplify packet routing"
    ],
    "correct_index": 0,
    "explanation": "In \"IP Addressing and Subnetting\", Subnet Mask is explained as: a 32-bit value that separates an IPv4 address into its network portion and its host portion.",
    "topic": "IP Addressing and Subnetting",
    "difficulty": "medium",
    "source_excerpt": "Subnet Mask \u2014 a 32-bit value that separates an IPv4 address into its network portion and its host portion."
  },
  {
    "id": "q-354b53a6",
    "question": "Fill in the blank based on TCP vs UDP Transport: \"Because UDP skips handshakes and retransmissions, it achieves much lower latency than ________ for real-time applications.\"",
    "options": [
      "UDP",
      "Subnet Mask",
      "VPN",
      "TCP"
    ],
    "correct_index": 3,
    "explanation": "The missing term is TCP. Source text: \"Because UDP skips handshakes and retransmissions, it achieves much lower latency than TCP for real-time applications.\"",
    "topic": "TCP vs UDP Transport",
    "difficulty": "hard",
    "source_excerpt": "Because UDP skips handshakes and retransmissions, it achieves much lower latency than TCP for real-time applications."
  },
  {
    "id": "q-183bc2ec",
    "question": "According to the uploaded notes, which statement best describes DDoS attack?",
    "options": [
      "A 32-bit logical identifier written as four decimal octets separated by dots, such as 192.168.1.10",
      "An application-layer request-response protocol used by web browsers to fetch HTML pages, stylesheets, images, and API data",
      "A distributed denial-of-service assault that floods a server with coordinated traffic from many compromised machines",
      "Described as stateless because each request is processed independently unless cookies or tokens maintain session context"
    ],
    "correct_index": 2,
    "explanation": "In \"Network Security Fundamentals\", DDoS attack is explained as: a distributed denial-of-service assault that floods a server with coordinated traffic from many compromised machines.",
    "topic": "Network Security Fundamentals",
    "difficulty": "medium",
    "source_excerpt": "DDoS attack \u2014 a distributed denial-of-service assault that floods a server with coordinated traffic from many compromised machines."
  },
  {
    "id": "q-84780ef5",
    "question": "Fill in the blank based on TCP vs UDP Transport: \"Common ________ use cases include live video streaming, online multiplayer gaming, VoIP calls, and quick DNS lookup queries.\"",
    "options": [
      "NAT",
      "Firewall",
      "IPv4 address",
      "UDP"
    ],
    "correct_index": 3,
    "explanation": "The missing term is UDP. Source text: \"Common UDP use cases include live video streaming, online multiplayer gaming, VoIP calls, and quick DNS lookup queries.\"",
    "topic": "TCP vs UDP Transport",
    "difficulty": "hard",
    "source_excerpt": "Common UDP use cases include live video streaming, online multiplayer gaming, VoIP calls, and quick DNS lookup queries."
  },
  {
    "id": "q-caac9b5b",
    "question": "According to the uploaded notes, which statement best describes DHCP?",
    "options": [
      "An application-layer request-response protocol used by web browsers to fetch HTML pages, stylesheets, images, and API data",
      "A network management protocol that automatically assigns IP addresses, subnet masks, default gateways, and DNS servers to...",
      "A seven-layer conceptual framework developed by ISO to standardize how computer systems communicate over a network",
      "A virtual private network that creates an encrypted tunnel across public internet infrastructure to protect remote traffic"
    ],
    "correct_index": 1,
    "explanation": "In \"IP Addressing and Subnetting\", DHCP is explained as: a network management protocol that automatically assigns IP addresses, subnet masks, default gateways, and DNS servers to devices.",
    "topic": "IP Addressing and Subnetting",
    "difficulty": "medium",
    "source_excerpt": "DHCP \u2014 a network management protocol that automatically assigns IP addresses, subnet masks, default gateways, and DNS servers to devices."
  },
  {
    "id": "q-caafe887",
    "question": "Fill in the blank based on HTTP, HTTPS and DNS: \"________ caching temporarily stores resolved records on browsers, operating systems, and recursive resolvers to reduce lookup latency.\"",
    "options": [
      "DNS",
      "TCP",
      "UDP",
      "Subnet Mask"
    ],
    "correct_index": 0,
    "explanation": "The missing term is DNS. Source text: \"DNS caching temporarily stores resolved records on browsers, operating systems, and recursive resolvers to reduce lookup latency.\"",
    "topic": "HTTP, HTTPS and DNS",
    "difficulty": "hard",
    "source_excerpt": "DNS caching temporarily stores resolved records on browsers, operating systems, and recursive resolvers to reduce lookup latency."
  },
  {
    "id": "q-a6c1b6a7",
    "question": "Fill in the blank based on TCP vs UDP Transport: \"Common ________ use cases include web browsing over HTTP or HTTPS, email delivery via SMTP, and reliable file transfer using FTP.\"",
    "options": [
      "IPv6 address",
      "TCP",
      "OSI Model",
      "HTTP"
    ],
    "correct_index": 1,
    "explanation": "The missing term is TCP. Source text: \"Common TCP use cases include web browsing over HTTP or HTTPS, email delivery via SMTP, and reliable file transfer using FTP.\"",
    "topic": "TCP vs UDP Transport",
    "difficulty": "hard",
    "source_excerpt": "Common TCP use cases include web browsing over HTTP or HTTPS, email delivery via SMTP, and reliable file transfer using FTP."
  },
  {
    "id": "q-fa8c2e7c",
    "question": "According to the uploaded notes, which statement best describes OSI Model?",
    "options": [
      "A foundational security model consisting of Confidentiality, Integrity, and Availability for protecting information systems",
      "The secure version of HTTP that encrypts traffic using TLS certificates over TCP port 443 to prevent eavesdropping and...",
      "A seven-layer conceptual framework developed by ISO to standardize how computer systems communicate over a network",
      "A 32-bit value that separates an IPv4 address into its network portion and its host portion"
    ],
    "correct_index": 2,
    "explanation": "In \"OSI Reference Model\", OSI Model is explained as: a seven-layer conceptual framework developed by ISO to standardize how computer systems communicate over a network.",
    "topic": "OSI Reference Model",
    "difficulty": "medium",
    "source_excerpt": "OSI Model \u2014 a seven-layer conceptual framework developed by ISO to standardize how computer systems communicate over a network."
  },
  {
    "id": "q-9de1f1a0",
    "question": "Fill in the blank based on OSI Reference Model: \"The ________ is a seven-layer conceptual framework developed by ISO to standardize how computer systems communicate over a network.\"",
    "options": [
      "HTTPS",
      "OSI Model",
      "HTTP",
      "DNS"
    ],
    "correct_index": 1,
    "explanation": "The missing term is OSI Model. Source text: \"The OSI Model is a seven-layer conceptual framework developed by ISO to standardize how computer systems communicate over a network.\"",
    "topic": "OSI Reference Model",
    "difficulty": "hard",
    "source_excerpt": "The OSI Model is a seven-layer conceptual framework developed by ISO to standardize how computer systems communicate over a network."
  },
  {
    "id": "q-d6161cce",
    "question": "Which of the following statements accurately reflects \"OSI Reference Model\" in your study material?",
    "options": [
      "DHCP is a network management protocol that automatically assigns IP addresses, subnet masks, default gateways, and DNS...",
      "HTTPS is the secure version of HTTP that encrypts traffic using TLS certificates over TCP port 443 to prevent eavesdropping...",
      "The OSI Model is a seven-layer conceptual framework developed by ISO to standardize how computer systems communicate over a...",
      "HTTP is described as stateless because each request is processed independently unless cookies or tokens maintain session..."
    ],
    "correct_index": 2,
    "explanation": "Directly supported by \"OSI Reference Model\" in your PDF: \"The OSI Model is a seven-layer conceptual framework developed by ISO to standardize how computer systems communicate over a network.\"",
    "topic": "OSI Reference Model",
    "difficulty": "medium",
    "source_excerpt": "The OSI Model is a seven-layer conceptual framework developed by ISO to standardize how computer systems communicate over a network."
  },
  {
    "id": "q-b044d994",
    "question": "According to the uploaded notes, which statement best describes TCP?",
    "options": [
      "A connection-oriented transport protocol that guarantees reliable, ordered delivery of byte streams between network hosts",
      "An application-layer request-response protocol used by web browsers to fetch HTML pages, stylesheets, images, and API data",
      "A distributed denial-of-service assault that floods a server with coordinated traffic from many compromised machines",
      "A 32-bit value that separates an IPv4 address into its network portion and its host portion"
    ],
    "correct_index": 0,
    "explanation": "In \"TCP vs UDP Transport\", TCP is explained as: a connection-oriented transport protocol that guarantees reliable, ordered delivery of byte streams between network hosts.",
    "topic": "TCP vs UDP Transport",
    "difficulty": "medium",
    "source_excerpt": "TCP \u2014 a connection-oriented transport protocol that guarantees reliable, ordered delivery of byte streams between network hosts."
  },
  {
    "id": "q-af361470",
    "question": "According to the uploaded notes, which statement best describes UDP?",
    "options": [
      "A connectionless transport protocol that sends independent datagrams with minimal header overhead and no delivery guarantee",
      "A 32-bit value that separates an IPv4 address into its network portion and its host portion",
      "A hierarchical naming system that translates human-readable domain names like example.com into machine-routable IP addresses",
      "The secure version of HTTP that encrypts traffic using TLS certificates over TCP port 443 to prevent eavesdropping and..."
    ],
    "correct_index": 0,
    "explanation": "In \"TCP vs UDP Transport\", UDP is explained as: a connectionless transport protocol that sends independent datagrams with minimal header overhead and no delivery guarantee.",
    "topic": "TCP vs UDP Transport",
    "difficulty": "medium",
    "source_excerpt": "UDP \u2014 a connectionless transport protocol that sends independent datagrams with minimal header overhead and no delivery guarantee."
  },
  {
    "id": "q-c4eeaeac",
    "question": "Fill in the blank based on TCP vs UDP Transport: \"A ________ header uses 20 bytes minimum, whereas a UDP header uses only 8 bytes to keep packet processing lightweight.\"",
    "options": [
      "TCP",
      "NAT",
      "Firewall",
      "IPv6 address"
    ],
    "correct_index": 0,
    "explanation": "The missing term is TCP. Source text: \"A TCP header uses 20 bytes minimum, whereas a UDP header uses only 8 bytes to keep packet processing lightweight.\"",
    "topic": "TCP vs UDP Transport",
    "difficulty": "hard",
    "source_excerpt": "A TCP header uses 20 bytes minimum, whereas a UDP header uses only 8 bytes to keep packet processing lightweight."
  },
  {
    "id": "q-4c3dba64",
    "question": "In the context of IP Addressing and Subnetting, which concept is described as: \"a 32-bit value that separates an IPv4 address into its network portion and its host portion\"?",
    "options": [
      "OSI Model",
      "HTTP",
      "Firewall",
      "Subnet Mask"
    ],
    "correct_index": 3,
    "explanation": "Your notes define Subnet Mask directly as: \"a 32-bit value that separates an IPv4 address into its network portion and its host portion.\"",
    "topic": "IP Addressing and Subnetting",
    "difficulty": "easy",
    "source_excerpt": "Subnet Mask: a 32-bit value that separates an IPv4 address into its network portion and its host portion."
  },
  {
    "id": "q-fcd10d67",
    "question": "In the context of IP Addressing and Subnetting, which concept is described as: \"a network management protocol that automatically assigns IP addresses, subnet masks, default gateways, and DNS servers to devices\"?",
    "options": [
      "DHCP",
      "DNS",
      "TCP",
      "OSI Model"
    ],
    "correct_index": 0,
    "explanation": "Your notes define DHCP directly as: \"a network management protocol that automatically assigns IP addresses, subnet masks, default gateways, and DNS servers to devices.\"",
    "topic": "IP Addressing and Subnetting",
    "difficulty": "easy",
    "source_excerpt": "DHCP: a network management protocol that automatically assigns IP addresses, subnet masks, default gateways, and DNS servers to devices."
  },
  {
    "id": "q-f61c4f41",
    "question": "In the context of IP Addressing and Subnetting, which concept is described as: \"a routing technique that translates private internal IP addresses into a shared public IP address so devices can access the internet\"?",
    "options": [
      "Subnet Mask",
      "IPv4 address",
      "Firewall",
      "NAT"
    ],
    "correct_index": 3,
    "explanation": "Your notes define NAT directly as: \"a routing technique that translates private internal IP addresses into a shared public IP address so devices can access the internet.\"",
    "topic": "IP Addressing and Subnetting",
    "difficulty": "easy",
    "source_excerpt": "NAT: a routing technique that translates private internal IP addresses into a shared public IP address so devices can access the internet."
  },
  {
    "id": "q-0655b578",
    "question": "According to the uploaded notes, which statement best describes IPv4 address?",
    "options": [
      "A 32-bit logical identifier written as four decimal octets separated by dots, such as 192.168.1.10",
      "A virtual private network that creates an encrypted tunnel across public internet infrastructure to protect remote traffic",
      "A connectionless transport protocol that sends independent datagrams with minimal header overhead and no delivery guarantee",
      "Described as stateless because each request is processed independently unless cookies or tokens maintain session context"
    ],
    "correct_index": 0,
    "explanation": "In \"IP Addressing and Subnetting\", IPv4 address is explained as: a 32-bit logical identifier written as four decimal octets separated by dots, such as 192.168.1.10.",
    "topic": "IP Addressing and Subnetting",
    "difficulty": "medium",
    "source_excerpt": "IPv4 address \u2014 a 32-bit logical identifier written as four decimal octets separated by dots, such as 192.168.1.10."
  },
  {
    "id": "q-c2d48355",
    "question": "According to the uploaded notes, which statement best describes IPv6 address?",
    "options": [
      "The secure version of HTTP that encrypts traffic using TLS certificates over TCP port 443 to prevent eavesdropping and...",
      "A network management protocol that automatically assigns IP addresses, subnet masks, default gateways, and DNS servers to...",
      "A 128-bit hexadecimal identifier designed to solve IPv4 address exhaustion and simplify packet routing",
      "A hierarchical naming system that translates human-readable domain names like example.com into machine-routable IP addresses"
    ],
    "correct_index": 2,
    "explanation": "In \"IP Addressing and Subnetting\", IPv6 address is explained as: a 128-bit hexadecimal identifier designed to solve IPv4 address exhaustion and simplify packet routing.",
    "topic": "IP Addressing and Subnetting",
    "difficulty": "medium",
    "source_excerpt": "IPv6 address \u2014 a 128-bit hexadecimal identifier designed to solve IPv4 address exhaustion and simplify packet routing."
  },
  {
    "id": "q-e6b96d7b",
    "question": "In the context of HTTP, HTTPS and DNS, which concept is described as: \"a hierarchical naming system that translates human-readable domain names like example.com into machine-routable IP addresses\"?",
    "options": [
      "DNS",
      "IPv4 address",
      "VPN",
      "NAT"
    ],
    "correct_index": 0,
    "explanation": "Your notes define DNS directly as: \"a hierarchical naming system that translates human-readable domain names like example.com into machine-routable IP addresses.\"",
    "topic": "HTTP, HTTPS and DNS",
    "difficulty": "easy",
    "source_excerpt": "DNS: a hierarchical naming system that translates human-readable domain names like example.com into machine-routable IP addresses."
  },
  {
    "id": "q-eb221d55",
    "question": "In the context of HTTP, HTTPS and DNS, which concept is described as: \"described as stateless because each request is processed independently unless cookies or tokens maintain session context\"?",
    "options": [
      "VPN",
      "HTTP",
      "UDP",
      "IPv4 address"
    ],
    "correct_index": 1,
    "explanation": "Your notes define HTTP directly as: \"described as stateless because each request is processed independently unless cookies or tokens maintain session context.\"",
    "topic": "HTTP, HTTPS and DNS",
    "difficulty": "easy",
    "source_excerpt": "HTTP: described as stateless because each request is processed independently unless cookies or tokens maintain session context."
  },
  {
    "id": "q-625de68c",
    "question": "According to the uploaded notes, which statement best describes HTTP?",
    "options": [
      "An application-layer request-response protocol used by web browsers to fetch HTML pages, stylesheets, images, and API data",
      "A distributed denial-of-service assault that floods a server with coordinated traffic from many compromised machines",
      "Described as stateless because each request is processed independently unless cookies or tokens maintain session context",
      "The secure version of HTTP that encrypts traffic using TLS certificates over TCP port 443 to prevent eavesdropping and..."
    ],
    "correct_index": 0,
    "explanation": "In \"HTTP, HTTPS and DNS\", HTTP is explained as: an application-layer request-response protocol used by web browsers to fetch HTML pages, stylesheets, images, and API data.",
    "topic": "HTTP, HTTPS and DNS",
    "difficulty": "medium",
    "source_excerpt": "HTTP \u2014 an application-layer request-response protocol used by web browsers to fetch HTML pages, stylesheets, images, and API data."
  },
  {
    "id": "q-24c29669",
    "question": "According to the uploaded notes, which statement best describes HTTPS?",
    "options": [
      "A hierarchical naming system that translates human-readable domain names like example.com into machine-routable IP addresses",
      "A connectionless transport protocol that sends independent datagrams with minimal header overhead and no delivery guarantee",
      "A virtual private network that creates an encrypted tunnel across public internet infrastructure to protect remote traffic",
      "The secure version of HTTP that encrypts traffic using TLS certificates over TCP port 443 to prevent eavesdropping and..."
    ],
    "correct_index": 3,
    "explanation": "In \"HTTP, HTTPS and DNS\", HTTPS is explained as: the secure version of HTTP that encrypts traffic using TLS certificates over TCP port 443 to prevent eavesdropping and tampering.",
    "topic": "HTTP, HTTPS and DNS",
    "difficulty": "medium",
    "source_excerpt": "HTTPS \u2014 the secure version of HTTP that encrypts traffic using TLS certificates over TCP port 443 to prevent eavesdropping and tampering."
  },
  {
    "id": "q-48985de0",
    "question": "Fill in the blank based on HTTP, HTTPS and DNS: \"Common ________ status codes include 200 OK for successful responses, 404 Not Found for missing resources, and 500 for server errors.\"",
    "options": [
      "Subnet Mask",
      "DNS",
      "HTTP",
      "IPv4 address"
    ],
    "correct_index": 2,
    "explanation": "The missing term is HTTP. Source text: \"Common HTTP status codes include 200 OK for successful responses, 404 Not Found for missing resources, and 500 for server errors.\"",
    "topic": "HTTP, HTTPS and DNS",
    "difficulty": "hard",
    "source_excerpt": "Common HTTP status codes include 200 OK for successful responses, 404 Not Found for missing resources, and 500 for server errors."
  },
  {
    "id": "q-c04597a4",
    "question": "In the context of Network Security Fundamentals, which concept is described as: \"a virtual private network that creates an encrypted tunnel across public internet infrastructure to protect remote traffic\"?",
    "options": [
      "DDoS attack",
      "VPN",
      "HTTPS",
      "TCP"
    ],
    "correct_index": 1,
    "explanation": "Your notes define VPN directly as: \"a virtual private network that creates an encrypted tunnel across public internet infrastructure to protect remote traffic.\"",
    "topic": "Network Security Fundamentals",
    "difficulty": "easy",
    "source_excerpt": "VPN: a virtual private network that creates an encrypted tunnel across public internet infrastructure to protect remote traffic."
  },
  {
    "id": "q-76a9c0c4",
    "question": "In the context of Network Security Fundamentals, which concept is described as: \"a distributed denial-of-service assault that floods a server with coordinated traffic from many compromised machines\"?",
    "options": [
      "DNS",
      "DDoS attack",
      "OSI Model",
      "IPv4 address"
    ],
    "correct_index": 1,
    "explanation": "Your notes define DDoS attack directly as: \"a distributed denial-of-service assault that floods a server with coordinated traffic from many compromised machines.\"",
    "topic": "Network Security Fundamentals",
    "difficulty": "easy",
    "source_excerpt": "DDoS attack: a distributed denial-of-service assault that floods a server with coordinated traffic from many compromised machines."
  },
  {
    "id": "q-ca4a04eb",
    "question": "According to the uploaded notes, which statement best describes CIA Triad?",
    "options": [
      "A 128-bit hexadecimal identifier designed to solve IPv4 address exhaustion and simplify packet routing",
      "Described as stateless because each request is processed independently unless cookies or tokens maintain session context",
      "A foundational security model consisting of Confidentiality, Integrity, and Availability for protecting information systems",
      "A routing technique that translates private internal IP addresses into a shared public IP address so devices can access the..."
    ],
    "correct_index": 2,
    "explanation": "In \"Network Security Fundamentals\", CIA Triad is explained as: a foundational security model consisting of Confidentiality, Integrity, and Availability for protecting information systems.",
    "topic": "Network Security Fundamentals",
    "difficulty": "medium",
    "source_excerpt": "CIA Triad \u2014 a foundational security model consisting of Confidentiality, Integrity, and Availability for protecting information systems."
  },
  {
    "id": "q-64f132bd",
    "question": "According to the uploaded notes, which statement best describes Firewall?",
    "options": [
      "The secure version of HTTP that encrypts traffic using TLS certificates over TCP port 443 to prevent eavesdropping and...",
      "A 32-bit logical identifier written as four decimal octets separated by dots, such as 192.168.1.10",
      "A security device or software filter that monitors and blocks unauthorized incoming or outgoing traffic based on configured...",
      "A routing technique that translates private internal IP addresses into a shared public IP address so devices can access the..."
    ],
    "correct_index": 2,
    "explanation": "In \"Network Security Fundamentals\", Firewall is explained as: a security device or software filter that monitors and blocks unauthorized incoming or outgoing traffic based on configured rules.",
    "topic": "Network Security Fundamentals",
    "difficulty": "medium",
    "source_excerpt": "Firewall \u2014 a security device or software filter that monitors and blocks unauthorized incoming or outgoing traffic based on configured rules."
  },
  {
    "id": "q-878882f0",
    "question": "Fill in the blank based on Network Security Fundamentals: \"The ________ is a foundational security model consisting of Confidentiality, Integrity, and Availability for protecting information systems.\"",
    "options": [
      "TCP",
      "Firewall",
      "DHCP",
      "CIA Triad"
    ],
    "correct_index": 3,
    "explanation": "The missing term is CIA Triad. Source text: \"The CIA Triad is a foundational security model consisting of Confidentiality, Integrity, and Availability for protecting information systems.\"",
    "topic": "Network Security Fundamentals",
    "difficulty": "hard",
    "source_excerpt": "The CIA Triad is a foundational security model consisting of Confidentiality, Integrity, and Availability for protecting information systems."
  },
  {
    "id": "q-ef1344bd",
    "question": "Fill in the blank based on Network Security Fundamentals: \"A ________ is a security device or software filter that monitors and blocks unauthorized incoming or outgoing traffic based on configured rules.\"",
    "options": [
      "DDoS attack",
      "IPv4 address",
      "HTTPS",
      "Firewall"
    ],
    "correct_index": 3,
    "explanation": "The missing term is Firewall. Source text: \"A Firewall is a security device or software filter that monitors and blocks unauthorized incoming or outgoing traffic based on configured rules.\"",
    "topic": "Network Security Fundamentals",
    "difficulty": "hard",
    "source_excerpt": "A Firewall is a security device or software filter that monitors and blocks unauthorized incoming or outgoing traffic based on configured rules."
  }
];

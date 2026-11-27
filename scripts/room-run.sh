#!/usr/bin/env bash
# Công cụ hỗ trợ quy trình cho phòng software-dev. KHÔNG phải tầng điều phối: mọi dispatch/theo dõi
# đi qua Orca (Run/Task/Dispatch/worker). Script chỉ: pin định nghĩa, dựng pack, chạy cổng cơ học,
# kiểm verdict, ghi ledger và gọi đúng lệnh orca tương ứng. Mặc định dry-run; --apply mới ghi/gọi.
# Xem: rooms/software-dev/room.yaml, docs/tasks/ (task record), scripts/test-room-run.sh.
exec python3 "$(cd "$(dirname "$0")" && pwd -P)/room_run.py" "$@"

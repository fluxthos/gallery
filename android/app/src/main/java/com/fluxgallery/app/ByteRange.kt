package com.fluxgallery.app

import java.io.FilterInputStream
import java.io.InputStream

/** One satisfiable `Range: bytes=` request, both ends inclusive. */
class ByteRange private constructor(val start: Long, val end: Long) {
    companion object {
        private val HEADER = Regex("bytes=([0-9]*)-([0-9]*)")

        /** Null when there is no header, or it is malformed, multi-part or unsatisfiable. */
        fun parse(header: String?, size: Long): ByteRange? {
            val (first, last) = HEADER.matchEntire(header ?: return null)?.destructured ?: return null
            if (first.isEmpty()) {
                val suffix = last.toLongOrNull() ?: return null
                return if (suffix > 0 && size > 0) ByteRange(maxOf(0, size - suffix), size - 1) else null
            }
            val start = first.toLongOrNull() ?: return null
            val end = if (last.isEmpty()) size - 1 else minOf(last.toLongOrNull() ?: return null, size - 1)
            return if (start <= end) ByteRange(start, end) else null
        }
    }
}

/**
 * Ends the stream after [remaining] bytes. For a 206 WebView skips `start` bytes of the returned
 * stream itself but does not stop at `end`, so the stream begins at byte 0 and is cut here
 * (measured on a device, tech-plan.md).
 */
class CutStream(source: InputStream, private var remaining: Long) : FilterInputStream(source) {
    override fun read(): Int {
        if (remaining <= 0) return -1
        val byte = super.read()
        if (byte >= 0) remaining--
        return byte
    }

    override fun read(buffer: ByteArray, offset: Int, length: Int): Int {
        if (remaining <= 0) return -1
        val count = super.read(buffer, offset, minOf(length.toLong(), remaining).toInt())
        if (count > 0) remaining -= count
        return count
    }

    override fun skip(count: Long): Long {
        val skipped = super.skip(minOf(count, remaining))
        remaining -= skipped
        return skipped
    }

    override fun available(): Int = minOf(super.available().toLong(), remaining).toInt()
}

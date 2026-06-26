import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { adminApi } from '../../api/admin'
import type { AdminRoomType, AdminRoom } from '../../types'

export default function AdminPrices() {
  const qc = useQueryClient()
  const [editingType, setEditingType] = useState<AdminRoomType | null>(null)
  const [editingRoom, setEditingRoom] = useState<AdminRoom | null>(null)
  const [addingRoomForType, setAddingRoomForType] = useState<AdminRoomType | null>(null)

  const { data: roomTypes, isLoading } = useQuery({
    queryKey: ['admin', 'roomtypes'],
    queryFn: adminApi.getRoomTypes,
  })

  const updateTypeMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => adminApi.updateRoomType(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'roomtypes'] }); setEditingType(null); toast.success('Updated!') },
    onError: (e: any) => toast.error(e.response?.data?.error?.message ?? 'Update failed'),
  })

  const updateRoomMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => adminApi.updateRoom(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'roomtypes'] }); setEditingRoom(null); toast.success('Room updated!') },
    onError: (e: any) => toast.error(e.response?.data?.error?.message ?? 'Update failed'),
  })

  const addRoomMutation = useMutation({
    mutationFn: ({ roomTypeId, data }: { roomTypeId: string; data: any }) => adminApi.addRoom(roomTypeId, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'roomtypes'] }); setAddingRoomForType(null); toast.success('Room added!') },
    onError: (e: any) => toast.error(e.response?.data?.error?.message ?? 'Failed to add room'),
  })

  if (isLoading) return <div className="p-6"><div className="animate-pulse space-y-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="bg-white rounded-xl h-32" />)}</div></div>

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Rooms & Prices</h1>

      <div className="space-y-6">
        {roomTypes?.map(rt => (
          <div key={rt.id} className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="bg-[#1a3557] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-lg">{rt.name}</h2>
                <p className="text-blue-200 text-sm">₹{rt.pricePerNight.toLocaleString()}/night · Max {rt.maxGuests} guests · {rt.rooms.length} room{rt.rooms.length !== 1 ? 's' : ''}</p>
              </div>
              <button onClick={() => setEditingType(rt)} className="bg-[#c9a84c] text-white px-4 py-1.5 rounded-lg text-sm hover:bg-[#e2c06e] hover:text-gray-900 transition-colors">Edit Type</button>
            </div>

            <div className="p-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mb-4">
                {rt.rooms.map(room => (
                  <div key={room.id} className={`border rounded-lg p-3 text-sm ${room.isActive ? 'border-gray-200' : 'border-red-200 bg-red-50'}`}>
                    <div className="font-medium text-gray-700 mb-1">{room.roomName}</div>
                    {room.roomNumber && <div className="text-gray-400 text-xs mb-1">#{room.roomNumber}</div>}
                    <div className={`text-xs ${room.isActive ? 'text-green-600' : 'text-red-500'}`}>{room.isActive ? 'Active' : 'Inactive'}</div>
                    <button onClick={() => setEditingRoom(room)} className="mt-2 text-[#1a3557] text-xs hover:underline">Edit</button>
                  </div>
                ))}
              </div>
              <button onClick={() => setAddingRoomForType(rt)}
                className="border-2 border-dashed border-gray-200 rounded-lg px-4 py-2 text-sm text-gray-400 hover:border-[#c9a84c] hover:text-[#c9a84c] transition-colors">
                + Add Room Unit
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Room Type Modal */}
      {editingType && (
        <EditRoomTypeModal
          roomType={editingType}
          onSave={(data) => updateTypeMutation.mutate({ id: editingType.id, data })}
          onClose={() => setEditingType(null)}
          isPending={updateTypeMutation.isPending}
        />
      )}

      {/* Edit Room Modal */}
      {editingRoom && (
        <EditRoomModal
          room={editingRoom}
          onSave={(data) => updateRoomMutation.mutate({ id: editingRoom.id, data })}
          onClose={() => setEditingRoom(null)}
          isPending={updateRoomMutation.isPending}
        />
      )}

      {/* Add Room Modal */}
      {addingRoomForType && (
        <AddRoomModal
          roomType={addingRoomForType}
          onSave={(data) => addRoomMutation.mutate({ roomTypeId: addingRoomForType.id, data })}
          onClose={() => setAddingRoomForType(null)}
          isPending={addRoomMutation.isPending}
        />
      )}
    </div>
  )
}

function EditRoomTypeModal({ roomType, onSave, onClose, isPending }: { roomType: AdminRoomType; onSave: (d: any) => void; onClose: () => void; isPending: boolean }) {
  const { register, handleSubmit } = useForm({
    defaultValues: {
      pricePerNight: roomType.pricePerNight,
      description: roomType.description ?? '',
      imageUrls: roomType.imageUrls.join('\n'),
      amenities: roomType.amenities.join(', '),
      isActive: roomType.isActive,
    },
  })

  return (
    <Modal title={`Edit: ${roomType.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit(d => onSave({
        pricePerNight: Number(d.pricePerNight),
        description: d.description,
        imageUrls: (d.imageUrls as string).split('\n').map((s: string) => s.trim()).filter(Boolean),
        amenities: (d.amenities as string).split(',').map((s: string) => s.trim()).filter(Boolean),
        isActive: Boolean(d.isActive),
      }))} className="space-y-3">
        <LabelInput label="Price/night (₹)" type="number" step="0.01" reg={register('pricePerNight', { valueAsNumber: true })} />
        <div>
          <label className="block text-sm text-gray-600 mb-1">Description</label>
          <textarea {...register('description')} rows={3} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]" />
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1">Image URLs (one per line)</label>
          <textarea {...register('imageUrls')} rows={4} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#1a3557]" />
        </div>
        <LabelInput label="Amenities (comma-separated)" reg={register('amenities')} />
        <div className="flex items-center gap-2">
          <input type="checkbox" {...register('isActive')} id="isActive" />
          <label htmlFor="isActive" className="text-sm text-gray-600">Active</label>
        </div>
        <ModalFooter onClose={onClose} isPending={isPending} />
      </form>
    </Modal>
  )
}

function EditRoomModal({ room, onSave, onClose, isPending }: { room: AdminRoom; onSave: (d: any) => void; onClose: () => void; isPending: boolean }) {
  const { register, handleSubmit } = useForm({
    defaultValues: { roomName: room.roomName, roomNumber: room.roomNumber ?? '', imageUrl: room.imageUrl ?? '', description: room.description ?? '', notes: room.notes ?? '', isActive: room.isActive },
  })

  return (
    <Modal title={`Edit Room: ${room.roomName}`} onClose={onClose}>
      <form onSubmit={handleSubmit(d => onSave({ ...d, isActive: Boolean(d.isActive) }))} className="space-y-3">
        <LabelInput label="Room Name" reg={register('roomName')} />
        <LabelInput label="Room Number" reg={register('roomNumber')} />
        <LabelInput label="Image URL" reg={register('imageUrl')} />
        <LabelInput label="Description" reg={register('description')} />
        <LabelInput label="Notes (internal)" reg={register('notes')} />
        <div className="flex items-center gap-2">
          <input type="checkbox" {...register('isActive')} id="roomIsActive" />
          <label htmlFor="roomIsActive" className="text-sm text-gray-600">Active</label>
        </div>
        <ModalFooter onClose={onClose} isPending={isPending} />
      </form>
    </Modal>
  )
}

function AddRoomModal({ roomType, onSave, onClose, isPending }: { roomType: AdminRoomType; onSave: (d: any) => void; onClose: () => void; isPending: boolean }) {
  const { register, handleSubmit } = useForm({ defaultValues: { roomName: '', roomNumber: '', imageUrl: '', description: '', notes: '' } })

  return (
    <Modal title={`Add Room to: ${roomType.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit(onSave)} className="space-y-3">
        <LabelInput label="Room Name *" reg={register('roomName')} />
        <LabelInput label="Room Number" reg={register('roomNumber')} />
        <LabelInput label="Image URL" reg={register('imageUrl')} />
        <LabelInput label="Description" reg={register('description')} />
        <LabelInput label="Notes (internal)" reg={register('notes')} />
        <ModalFooter onClose={onClose} isPending={isPending} saveLabel="Add Room" />
      </form>
    </Modal>
  )
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-800">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  )
}

function LabelInput({ label, reg, ...rest }: { label: string; reg: any; [k: string]: any }) {
  return (
    <div>
      <label className="block text-sm text-gray-600 mb-1">{label}</label>
      <input {...reg} {...rest} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3557]" />
    </div>
  )
}

function ModalFooter({ onClose, isPending, saveLabel = 'Save Changes' }: { onClose: () => void; isPending: boolean; saveLabel?: string }) {
  return (
    <div className="flex gap-3 pt-2">
      <button type="button" onClick={onClose} className="flex-1 border border-gray-200 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">Cancel</button>
      <button type="submit" disabled={isPending} className="flex-1 bg-[#1a3557] text-white py-2 rounded-lg text-sm font-medium hover:bg-[#122540] disabled:opacity-50">
        {isPending ? 'Saving...' : saveLabel}
      </button>
    </div>
  )
}
